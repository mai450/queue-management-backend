import {
  Injectable,
  NotFoundException,
  ConflictException,
} from '@nestjs/common';

import { PrismaService } from '../prisma/prisma.service';
import { CreateStaffDto } from './dto/create-staff.dto';

import { UserRole } from '@prisma/client';
import * as bcrypt from 'bcrypt';

@Injectable()
export class StaffService {
  constructor(private prisma: PrismaService) {}

  // Create Staff
  async create(dto: CreateStaffDto) {
    const existingEmail = await this.prisma.user.findUnique({
      where: { email: dto.email },
    });

    if (existingEmail) {
      throw new ConflictException('Email already exists');
    }

    if (dto.phone) {
      const existingPhone = await this.prisma.user.findUnique({
        where: { phone: dto.phone },
      });

      if (existingPhone) {
        throw new ConflictException('Phone already exists');
      }
    }

    const hashedPassword = await bcrypt.hash(dto.password, 10);

    const staff = await this.prisma.user.create({
      data: {
        fullName: dto.fullName,
        email: dto.email,
        password: hashedPassword,
        phone: dto.phone,
        role: UserRole.STAFF,
      },
      select: {
        id: true,
        fullName: true,
        email: true,
        phone: true,
        role: true,
        createdAt: true,
      },
    });

    return {
      message: 'Staff created successfully',
      staff,
    };
  }

  // Get All Staff
  async findAll() {
    return this.prisma.user.findMany({
      where: {
        role: UserRole.STAFF,
      },
      select: {
        id: true,
        fullName: true,
        email: true,
        phone: true,
        role: true,
        assignments: {
          include: {
            branch: {
              select: {
                id: true,
                name: true,
                address: true,
              },
            },
          },
        },
      },
      orderBy: {
        fullName: 'asc',
      },
    });
  }

  // Get One Staff
  async findOne(id: string) {
    const staff = await this.prisma.user.findFirst({
      where: {
        id,
        role: UserRole.STAFF,
      },
      select: {
        id: true,
        fullName: true,
        email: true,
        phone: true,
        role: true,
        createdAt: true,
        assignments: {
          include: {
            branch: {
              select: {
                id: true,
                name: true,
                address: true,
              },
            },
          },
        },
      },
    });

    if (!staff) {
      throw new NotFoundException('Staff not found');
    }

    return staff;
  }

  // Assign Staff To Branch
  async assignToBranch(staffId: string, branchId: string) {
    const staff = await this.prisma.user.findFirst({
      where: {
        id: staffId,
        role: UserRole.STAFF,
      },
    });

    if (!staff) {
      throw new NotFoundException('Staff not found');
    }

    const branch = await this.prisma.branch.findFirst({
      where: {
        id: branchId,
        isActive: true,
      },
    });

    if (!branch) {
      throw new NotFoundException('Branch not found or inactive');
    }

    const existingAssignment =
      await this.prisma.staffBranchAssignment.findUnique({
        where: {
          userId_branchId: {
            userId: staffId,
            branchId,
          },
        },
      });

    if (existingAssignment) {
      throw new ConflictException(
        'Staff is already assigned to this branch',
      );
    }

    return this.prisma.staffBranchAssignment.create({
      data: {
        userId: staffId,
        branchId,
      },
      include: {
        user: {
          select: {
            id: true,
            fullName: true,
            email: true,
            role: true,
          },
        },
        branch: {
          select: {
            id: true,
            name: true,
            address: true,
          },
        },
      },
    });
  }

  // Remove Staff From Branch
  async removeFromBranch(staffId: string, branchId: string) {
    const assignment =
      await this.prisma.staffBranchAssignment.findUnique({
        where: {
          userId_branchId: {
            userId: staffId,
            branchId,
          },
        },
      });

    if (!assignment) {
      throw new NotFoundException(
        'Staff assignment not found',
      );
    }

    await this.prisma.staffBranchAssignment.delete({
      where: {
        id: assignment.id,
      },
    });

    return {
      message: 'Staff removed from branch successfully',
    };
  }
}