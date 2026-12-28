
import {
  Injectable,
  NotFoundException,
  ForbiddenException,
  BadRequestException,
} from '@nestjs/common';

import { PrismaService } from '../prisma/prisma.service';

import {
  Prisma,
  TicketStatus,
} from '@prisma/client';

@Injectable()
export class DashboardService {
  constructor(private prisma: PrismaService) {}

  private getTodayQueueDate() {
    const now = new Date();

    return new Date(
      Date.UTC(
        now.getFullYear(),
        now.getMonth(),
        now.getDate(),
      ),
    );
  }

  // 1. Customer Dashboard
  async getCustomerDashboard(
    userId: string,
    ticketId: string,
  ) {
    const ticket = await this.prisma.ticket.findFirst({
      where: {
        id: ticketId,
        userId,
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
        counter: {
          select: {
            id: true,
            name: true,
          },
        },
      },
    });

    if (!ticket) {
      throw new NotFoundException('Ticket not found');
    }

    const activeStatuses = [
      TicketStatus.WAITING,
      TicketStatus.CALLED,
      TicketStatus.SERVING,
    ];

    const peopleAhead = await this.prisma.ticket.count({
      where: {
        branchId: ticket.branchId,
        serviceId: ticket.serviceId,
        queueDate: ticket.queueDate,
        number: {
          lt: ticket.number,
        },
        status: {
          in: activeStatuses,
        },
      },
    });

    const currentServingTicket =
      await this.prisma.ticket.findFirst({
        where: {
          branchId: ticket.branchId,
          serviceId: ticket.serviceId,
          queueDate: ticket.queueDate,
          status: TicketStatus.SERVING,
        },
        orderBy: {
          number: 'asc',
        },
        select: {
          number: true,
          counter: {
            select: {
              name: true,
            },
          },
        },
      });

    return {
      ticket: {
        id: ticket.id,
        number: ticket.number,
        status: ticket.status,
        queueDate: ticket.queueDate,
        createdAt: ticket.createdAt,
        branch: ticket.branch,
        service: ticket.service,
        counter: ticket.counter,
      },
      queue: {
        peopleAhead,
        queuePosition:
          ticket.status === TicketStatus.WAITING
            ? peopleAhead + 1
            : null,
        currentServingTicket,
      },
    };
  }

  // 2. Staff Dashboard
  async getStaffDashboard(
    staffId: string,
    counterId: string,
  ) {
    if (!counterId) {
      throw new BadRequestException(
        'counterId is required',
      );
    }

    const counter = await this.prisma.counter.findFirst({
      where: {
        id: counterId,
        staffId,
        isActive: true,
      },
      include: {
        branch: {
          select: {
            id: true,
            name: true,
            address: true,
          },
        },
      },
    });

    if (!counter) {
      throw new ForbiddenException(
        'You are not assigned to this active counter',
      );
    }

    const queueDate = this.getTodayQueueDate();

    const [currentTicket, waitingCount] =
      await Promise.all([
        this.prisma.ticket.findFirst({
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
          },
        }),

        this.prisma.ticket.count({
          where: {
            branchId: counter.branchId,
            queueDate,
            status: TicketStatus.WAITING,
          },
        }),
      ]);

    return {
      counter: {
        id: counter.id,
        name: counter.name,
        isActive: counter.isActive,
      },
      branch: counter.branch,
      currentTicket,
      waitingCount,
    };
  }

  // 3. Admin Dashboard
  async getAdminDashboard(branchId?: string) {
    const queueDate = this.getTodayQueueDate();

    const where: Prisma.TicketWhereInput = {
      queueDate,
    };

    if (branchId) {
      const branch = await this.prisma.branch.findUnique({
        where: {
          id: branchId,
        },
        select: {
          id: true,
          name: true,
        },
      });

      if (!branch) {
        throw new NotFoundException('Branch not found');
      }

      where.branchId = branchId;
    }

    const [
      total,
      waiting,
      called,
      serving,
      completed,
      skipped,
      cancelled,
    ] = await Promise.all([
      this.prisma.ticket.count({ where }),

      this.prisma.ticket.count({
        where: {
          ...where,
          status: TicketStatus.WAITING,
        },
      }),

      this.prisma.ticket.count({
        where: {
          ...where,
          status: TicketStatus.CALLED,
        },
      }),

      this.prisma.ticket.count({
        where: {
          ...where,
          status: TicketStatus.SERVING,
        },
      }),

      this.prisma.ticket.count({
        where: {
          ...where,
          status: TicketStatus.COMPLETED,
        },
      }),

      this.prisma.ticket.count({
        where: {
          ...where,
          status: TicketStatus.SKIPPED,
        },
      }),

      this.prisma.ticket.count({
        where: {
          ...where,
          status: TicketStatus.CANCELLED,
        },
      }),
    ]);

    return {
      date: queueDate,
      branchId: branchId ?? null,
      statistics: {
        total,
        waiting,
        called,
        serving,
        completed,
        skipped,
        cancelled,
      },
    };
  }
}
