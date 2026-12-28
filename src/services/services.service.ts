import {
  Injectable,
  NotFoundException,
} from '@nestjs/common';

import { PrismaService } from '../prisma/prisma.service';

import { CreateServiceDto } from './dto/create-service.dto';
import { UpdateServiceDto } from './dto/update-service.dto';
import { UpdateServiceStatusDto } from './dto/update-service-status.dto';

@Injectable()
export class ServicesService {
  constructor(private prisma: PrismaService) {}

  // Get all active services in a branch
  async findAllByBranch(branchId: string) {
    const branch = await this.prisma.branch.findFirst({
      where: {
        id: branchId,
        isActive: true,
      },
    });

    if (!branch) {
      throw new NotFoundException('Branch not found');
    }

    return this.prisma.service.findMany({
      where: {
        branchId,
        isActive: true,
      },
      orderBy: {
        name: 'asc',
      },
    });
  }

  // Create a service inside a branch
  async create(
    branchId: string,
    createServiceDto: CreateServiceDto,
  ) {
    const branch = await this.prisma.branch.findFirst({
      where: {
        id: branchId,
        isActive: true,
      },
    });

    if (!branch) {
      throw new NotFoundException('Branch not found');
    }

    return this.prisma.service.create({
      data: {
        ...createServiceDto,
        branchId,
      },
    });
  }

  // Update service information
  async update(
    id: string,
    updateServiceDto: UpdateServiceDto,
  ) {
    const service = await this.prisma.service.findUnique({
      where: {
        id,
      },
    });

    if (!service) {
      throw new NotFoundException('Service not found');
    }

    return this.prisma.service.update({
      where: {
        id,
      },
      data: updateServiceDto,
    });
  }

  // Activate or deactivate a service
  async updateStatus(
    id: string,
    updateStatusDto: UpdateServiceStatusDto,
  ) {
    const service = await this.prisma.service.findUnique({
      where: {
        id,
      },
    });

    if (!service) {
      throw new NotFoundException('Service not found');
    }

    return this.prisma.service.update({
      where: {
        id,
      },
      data: {
        isActive: updateStatusDto.isActive,
      },
    });
  }
}