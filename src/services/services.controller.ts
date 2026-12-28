import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';

import { ServicesService } from './services.service';

import { CreateServiceDto } from './dto/create-service.dto';
import { UpdateServiceDto } from './dto/update-service.dto';
import { UpdateServiceStatusDto } from './dto/update-service-status.dto';

import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles/roles.guard';
import { Roles } from '../auth/decorators/roles/roles.decorator';

import { UserRole } from '@prisma/client';

@Controller()
export class ServicesController {
  constructor(
    private readonly servicesService: ServicesService,
  ) {}

  // Get services by branch
  @Get('branches/:branchId/services')
  findAllByBranch(@Param('branchId') branchId: string) {
    return this.servicesService.findAllByBranch(branchId);
  }

  // Create service - Admin only
  @Post('branches/:branchId/services')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  create(
    @Param('branchId') branchId: string,
    @Body() createServiceDto: CreateServiceDto,
  ) {
    return this.servicesService.create(
      branchId,
      createServiceDto,
    );
  }

  // Update service - Admin only
  @Patch('services/:id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  update(
    @Param('id') id: string,
    @Body() updateServiceDto: UpdateServiceDto,
  ) {
    return this.servicesService.update(id, updateServiceDto);
  }

  // Activate or deactivate service - Admin only
  @Patch('services/:id/status')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  updateStatus(
    @Param('id') id: string,
    @Body() updateStatusDto: UpdateServiceStatusDto,
  ) {
    return this.servicesService.updateStatus(
      id,
      updateStatusDto,
    );
  }
}