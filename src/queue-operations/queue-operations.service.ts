import {
  Injectable,
  NotFoundException,
  ConflictException,
  BadRequestException,
  ForbiddenException,
} from '@nestjs/common';

import { PrismaService } from '../prisma/prisma.service';
import { RealtimeGateway } from '../realtime/realtime.gateway';

import {
  Prisma,
  TicketStatus,
} from '@prisma/client';

@Injectable()
export class QueueOperationsService {
  constructor(private prisma: PrismaService , private realtimeGateway: RealtimeGateway,) {}

  // Call Next Waiting Ticket
  async callNext(staffId: string, counterId: string) {
    // Retry if a concurrent transaction conflicts.
    for (let attempt = 0; attempt < 3; attempt++) {
      try {
       const result = await this.prisma.$transaction(
          async (tx) => {
            const counter = await tx.counter.findFirst({
              where: {
                id: counterId,
                staffId,
                isActive: true,
              },
            });

            if (!counter) {
              throw new ForbiddenException(
                'You are not assigned to this active counter',
              );
            }

            // Check whether this counter already has an active ticket.
            const currentTicket = await tx.ticket.findFirst({
              where: {
                counterId,
                status: {
                  in: [
                    TicketStatus.CALLED,
                    TicketStatus.SERVING,
                  ],
                },
              },
            });

            if (currentTicket) {
              throw new ConflictException(
                'This counter already has an active ticket',
              );
            }
            const now = new Date();

const queueDate = new Date(
  Date.UTC(
    now.getFullYear(),
    now.getMonth(),
    now.getDate(),
  ),
 ); 
            // Find the oldest waiting ticket in this branch.
            const nextTicket = await tx.ticket.findFirst({
              where: {
                branchId: counter.branchId,
                status: TicketStatus.WAITING,
                queueDate,
              },
              orderBy: [
                { createdAt: 'asc' },
                { number: 'asc' },
              ],
            });

            if (!nextTicket) {
              return {
                message: 'No waiting tickets available',
                ticket: null,
              };
            }

            // Claim the ticket only if it is still waiting.
            const updated = await tx.ticket.updateMany({
              where: {
                id: nextTicket.id,
                status: TicketStatus.WAITING,
              },
              data: {
                status: TicketStatus.CALLED,
                counterId,
              },
            });

            if (updated.count === 0) {
              throw new ConflictException(
                'Ticket was already called. Please try again',
              );
            }

            const ticket = await tx.ticket.findUnique({
              where: {
                id: nextTicket.id,
              },
              include: {
                user: {
                  select: {
                    id: true,
                    fullName: true,
                    phone: true,
                  },
                },
                branch: {
                  select: {
                    id: true,
                    name: true,
                  },
                },
                service: {
                  select: {
                    id: true,
                    name: true,
                    averageDuration: true,
                  },
                },
                counter: {
                  select: {
                    id: true,
                    name: true,
                  },
                },
              },
            });

            return {
              message: 'Ticket called successfully',
              ticket,
            };
          },
          {
            isolationLevel:
              Prisma.TransactionIsolationLevel.Serializable,
          },
        );
        if (result.ticket) {
         this.realtimeGateway.emitTicketCalled(result.ticket);
      }

       return result;
      } catch (error) {
        if (
          error instanceof Prisma.PrismaClientKnownRequestError &&
          error.code === 'P2034' &&
          attempt < 2
        ) {
          continue;
        }

        throw error;
      }
    }

    throw new ConflictException(
      'Could not call next ticket. Please try again',
    );
  }

  // Get Current Ticket On Counter
  async getCurrentTicket(
    staffId: string,
    counterId: string,
  ) {
    if (!counterId) {
  throw new BadRequestException('counterId is required');
}
    const counter = await this.prisma.counter.findFirst({
      where: {
        id: counterId,
        staffId,
        isActive: true,
      },
    });

    if (!counter) {
      throw new ForbiddenException(
        'You are not assigned to this active counter',
      );
    }

    return this.prisma.ticket.findFirst({
      where: {
        counterId,
        status: {
          in: [
            TicketStatus.CALLED,
            TicketStatus.SERVING,
          ],
        },
      },
      include: {
        user: {
          select: {
            id: true,
            fullName: true,
            phone: true,
          },
        },
        service: true,
        branch: true,
        counter: true,
      },
    });
  }

  // Validate that the ticket belongs to this staff member's counter.
  private async findAssignedTicket(
    ticketId: string,
    staffId: string,
  ) {
    const ticket = await this.prisma.ticket.findUnique({
      where: {
        id: ticketId,
      },
      include: {
        counter: true,
      },
    });

    if (!ticket || ticket.counter?.staffId !== staffId) {
      throw new NotFoundException('Ticket not found');
    }

    return ticket;
  }

  // Change Ticket Status
  private async changeStatus(
    ticketId: string,
    staffId: string,
    allowedStatuses: TicketStatus[],
    newStatus: TicketStatus,
  ) {
    const ticket = await this.findAssignedTicket(
      ticketId,
      staffId,
    );

    if (!allowedStatuses.includes(ticket.status)) {
      throw new BadRequestException(
        `Cannot change ticket status from ${ticket.status} to ${newStatus}`,
      );
    }

    const updated = await this.prisma.ticket.updateMany({
      where: {
        id: ticketId,
        counterId: ticket.counterId,
        status: {
          in: allowedStatuses,
        },
      },
      data: {
        status: newStatus,
      },
    });

    if (updated.count === 0) {
      throw new ConflictException(
        'Ticket status changed. Please refresh and try again',
      );
    }

    // return this.prisma.ticket.findUnique({
    //   where: {
    //     id: ticketId,
    //   },
    //   include: {
    //     user: {
    //       select: {
    //         id: true,
    //         fullName: true,
    //         phone: true,
    //       },
    //     },
    //     service: true,
    //     branch: true,
    //     counter: true,
    //   },
    // });

    const updatedTicket = await this.prisma.ticket.findUnique({
  where: { id: ticketId },
  include: {
    user: {
      select: { id: true, fullName: true, phone: true },
    },
    service: true,
    branch: true,
    counter: true,
  },
});

if (updatedTicket) {
  this.realtimeGateway.emitTicketStatusUpdated(updatedTicket);
}

return updatedTicket;
  }

  // Start Serving
  async startServing(ticketId: string, staffId: string) {
    return this.changeStatus(
      ticketId,
      staffId,
      [TicketStatus.CALLED],
      TicketStatus.SERVING,
    );
  }

  // Complete Ticket
  async complete(ticketId: string, staffId: string) {
    return this.changeStatus(
      ticketId,
      staffId,
      [TicketStatus.SERVING],
      TicketStatus.COMPLETED,
    );
  }

  // Skip Ticket
  async skip(ticketId: string, staffId: string) {
    return this.changeStatus(
      ticketId,
      staffId,
      [TicketStatus.CALLED],
      TicketStatus.SKIPPED,
    );
  }

  // Cancel Ticket
  async cancel(ticketId: string, staffId: string) {
    return this.changeStatus(
      ticketId,
      staffId,
      [
        TicketStatus.CALLED,
        TicketStatus.SERVING,
      ],
      TicketStatus.CANCELLED,
    );
  }
}