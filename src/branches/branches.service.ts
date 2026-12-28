import {
  Injectable,
  NotFoundException,
} from '@nestjs/common';

import { PrismaService } from '../prisma/prisma.service';

import { CreateBranchDto } from './dto/create-branch.dto';
import { UpdateBranchDto } from './dto/update-branch.dto';

@Injectable()
export class BranchesService {
  constructor(private prisma: PrismaService) {}

  // Get all active branches
  async findAll() {
    return this.prisma.branch.findMany({
      where: {
        isActive: true,
      },
      orderBy: {
        name: 'asc',
      },
    });
  }

  // Get one branch with its active services
  async findOne(id: string) {
    const branch = await this.prisma.branch.findFirst({
      where: {
        id,
        isActive: true,
      },
      include: {
        services: {
          where: {
            isActive: true,
          },
          select: {
            id: true,
            name: true,
            description: true,
            averageDuration: true,
          },
        },
      },
    });

    if (!branch) {
      throw new NotFoundException('Branch not found');
    }

    return branch;
  }

  // Create a new branch
  async create(createBranchDto: CreateBranchDto) {
    return this.prisma.branch.create({
      data: createBranchDto,
    });
  }

  // Update an existing branch
  async update(id: string, updateBranchDto: UpdateBranchDto) {
    const branch = await this.prisma.branch.findFirst({
      where: {
        id,
        isActive: true,
      },
    });

    if (!branch) {
      throw new NotFoundException('Branch not found');
    }

    return this.prisma.branch.update({
      where: {
        id,
      },
      data: updateBranchDto,
    });
  }
}