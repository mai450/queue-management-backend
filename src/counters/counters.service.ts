import {
  Injectable,
  NotFoundException,
  ConflictException,
  BadRequestException,
} from '@nestjs/common';

import { PrismaService } from '../prisma/prisma.service';

import { CreateCounterDto } from './dto/create-counter.dto';
import { UserRole } from '@prisma/client';

@Injectable()
export class CountersService {
  constructor(private prisma: PrismaService) {}

  // Create Counter
  async create(branchId: string, dto: CreateCounterDto) {
    const branch = await this.prisma.branch.findFirst({
      where: {
        id: branchId,
        isActive: true,
      },
    });

    if (!branch) {
      throw new NotFoundException('Branch not found or inactive');
    }

    const existingCounter = await this.prisma.counter.findFirst({
      where: {
        branchId,
        name: dto.name,
      },
    });

    if (existingCounter) {
      throw new ConflictException(
        'Counter name already exists in this branch',
      );
    }

    return this.prisma.counter.create({
      data: {
        name: dto.name,
        branchId,
      },
      include: {
        branch: {
          select: {
            id: true,
            name: true,
          },
        },
      },
    });
  }

  // Get All Counters In A Branch
  async findAllByBranch(branchId: string) {
    const branch = await this.prisma.branch.findFirst({
      where: {
        id: branchId,
        isActive: true,
      },
    });

    if (!branch) {
      throw new NotFoundException('Branch not found or inactive');
    }

    return this.prisma.counter.findMany({
      where: {
        branchId,
      },
      include: {
        staff: {
          select: {
            id: true,
            fullName: true,
            email: true,
          },
        },
      },
      orderBy: {
        name: 'asc',
      },
    });
  }

  // Get One Counter
  async findOne(id: string) {
    const counter = await this.prisma.counter.findUnique({
      where: {
        id,
      },
      include: {
        branch: {
          select: {
            id: true,
            name: true,
            address: true,
          },
        },
        staff: {
          select: {
            id: true,
            fullName: true,
            email: true,
            role: true,
          },
        },
      },
    });

    if (!counter) {
      throw new NotFoundException('Counter not found');
    }

    return counter;
  }

  // Assign Staff To Counter
  async assignStaff(
    counterId: string,
    staffId: string,
  ) {
    const counter = await this.prisma.counter.findUnique({
      where: {
        id: counterId,
      },
    });

    if (!counter) {
      throw new NotFoundException('Counter not found');
    }

    if (!counter.isActive) {
      throw new BadRequestException('Counter is inactive');
    }

    const staff = await this.prisma.user.findFirst({
      where: {
        id: staffId,
        role: UserRole.STAFF,
      },
    });

    if (!staff) {
      throw new NotFoundException('Staff not found');
    }

    const assignment =
      await this.prisma.staffBranchAssignment.findUnique({
        where: {
          userId_branchId: {
            userId: staffId,
            branchId: counter.branchId,
          },
        },
      });

    if (!assignment) {
      throw new BadRequestException(
        'Staff is not assigned to this branch',
      );
    }

    // One staff member can operate one active counter
    // in the same branch at a time.
    const existingCounter = await this.prisma.counter.findFirst({
      where: {
        staffId,
        branchId: counter.branchId,
        isActive: true,
        id: {
          not: counterId,
        },
      },
    });

    if (existingCounter) {
      throw new ConflictException(
        'Staff is already assigned to another active counter',
      );
    }

    return this.prisma.counter.update({
      where: {
        id: counterId,
      },
      data: {
        staffId,
      },
      include: {
        staff: {
          select: {
            id: true,
            fullName: true,
            email: true,
          },
        },
        branch: {
          select: {
            id: true,
            name: true,
          },
        },
      },
    });
  }

  // Remove Staff From Counter
  async removeStaff(counterId: string) {
    const counter = await this.prisma.counter.findUnique({
      where: {
        id: counterId,
      },
    });

    if (!counter) {
      throw new NotFoundException('Counter not found');
    }

    if (!counter.staffId) {
      throw new BadRequestException(
        'No staff assigned to this counter',
      );
    }

    await this.prisma.counter.update({
      where: {
        id: counterId,
      },
      data: {
        staffId: null,
      },
    });

    return {
      message: 'Staff removed from counter successfully',
    };
  }

  // Update Counter Status
  async updateStatus(
    counterId: string,
    isActive: boolean,
  ) {
    const counter = await this.prisma.counter.findUnique({
      where: {
        id: counterId,
      },
    });

    if (!counter) {
      throw new NotFoundException('Counter not found');
    }

    return this.prisma.counter.update({
      where: {
        id: counterId,
      },
      data: {
        isActive,
      },
    });
  }
}