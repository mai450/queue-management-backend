import {
  Injectable,
  NotFoundException,
} from '@nestjs/common';

import { PrismaService } from '../prisma/prisma.service';

import { CreateTicketDto } from './dto/create-ticket.dto';

import { TicketStatus } from '@prisma/client';

@Injectable()
export class TicketsService {
  constructor(private prisma: PrismaService) {}

  // Create a new ticket
  async create(userId: string, dto: CreateTicketDto) {
    const { branchId, serviceId } = dto;

    // Check if branch exists and is active
    const branch = await this.prisma.branch.findFirst({
      where: {
        id: branchId,
        isActive: true,
      },
    });

    if (!branch) {
      throw new NotFoundException('Branch not found');
    }

    // Check if service exists and belongs to this branch
    const service = await this.prisma.service.findFirst({
      where: {
        id: serviceId,
        branchId,
        isActive: true,
      },
    });

    if (!service) {
      throw new NotFoundException(
        'Service not found or inactive in this branch',
      );
    }

    // Use the server's local calendar date
    const now = new Date();

    const queueDate = new Date(
      Date.UTC(
        now.getFullYear(),
        now.getMonth(),
        now.getDate(),
      ),
    );

    // Generate the next ticket number atomically
    const ticket = await this.prisma.$transaction(async (tx) => {
      const sequence = await tx.queueSequence.upsert({
        where: {
          branchId_serviceId_queueDate: {
            branchId,
            serviceId,
            queueDate,
          },
        },

        create: {
          branchId,
          serviceId,
          queueDate,
          lastNumber: 1,
        },

        update: {
          lastNumber: {
            increment: 1,
          },
        },
      });

      return tx.ticket.create({
        data: {
          number: sequence.lastNumber,
          userId,
          branchId,
          serviceId,
          queueDate,
        },

        include: {
          branch: {
            select: {
              id: true,
              name: true,
              address: true,
            },
          },

          service: {
            select: {
              id: true,
              name: true,
              averageDuration: true,
            },
          },
        },
      });
    });

    const peopleAhead = await this.getPeopleAhead(ticket);

    return {
      message: 'Ticket created successfully',
      ticket,
      queueInfo: {
        peopleAhead,
        queuePosition: peopleAhead + 1,
      },
    };
  }

  // Get the number of active tickets before this ticket
  private async getPeopleAhead(ticket: {
    branchId: string;
    serviceId: string;
    queueDate: Date;
    number: number;
  }) {
    return this.prisma.ticket.count({
      where: {
        branchId: ticket.branchId,
        serviceId: ticket.serviceId,
        queueDate: ticket.queueDate,

        number: {
          lt: ticket.number,
        },

        status: {
          in: [
            TicketStatus.WAITING,
            TicketStatus.CALLED,
            TicketStatus.SERVING,
          ],
        },
      },
    });
  }

  // Get all tickets for the logged-in user
  async findMyTickets(userId: string) {
    return this.prisma.ticket.findMany({
      where: {
        userId,
      },

      include: {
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
          },
        },
      },

      orderBy: {
        createdAt: 'desc',
      },
    });
  }

  // Get ticket details
  async findOne(id: string, userId: string) {
    const ticket = await this.prisma.ticket.findFirst({
      where: {
        id,
        userId,
      },

      include: {
        branch: true,
        service: true,
        counter: true,
      },
    });

    if (!ticket) {
      throw new NotFoundException('Ticket not found');
    }

    const activeStatuses: TicketStatus[] = [
  TicketStatus.WAITING,
  TicketStatus.CALLED,
  TicketStatus.SERVING,
];

    if (!activeStatuses.includes(ticket.status)) {
      return {
        ticket,
        queueInfo: null,
      };
    }

    const peopleAhead = await this.getPeopleAhead(ticket);

    return {
      ticket,
      queueInfo: {
        peopleAhead,
        queuePosition: peopleAhead + 1,
      },
    };
  }
}