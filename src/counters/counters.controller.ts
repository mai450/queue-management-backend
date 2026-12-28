import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';

import { CountersService } from './counters.service';

import { CreateCounterDto } from './dto/create-counter.dto';
import { AssignCounterStaffDto } from './dto/assign-counter-staff.dto';
import { UpdateCounterStatusDto } from './dto/update-counter-status.dto';

import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles/roles.guard';
import { Roles } from '../auth/decorators/roles/roles.decorator';

import { UserRole } from '@prisma/client';

@Controller()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(UserRole.ADMIN)
export class CountersController {
  constructor(
    private readonly countersService: CountersService,
  ) {}

  @Post('branches/:branchId/counters')
  create(
    @Param('branchId') branchId: string,
    @Body() dto: CreateCounterDto,
  ) {
    return this.countersService.create(branchId, dto);
  }

  @Get('branches/:branchId/counters')
  findAllByBranch(
    @Param('branchId') branchId: string,
  ) {
    return this.countersService.findAllByBranch(branchId);
  }

  @Get('counters/:id')
  findOne(@Param('id') id: string) {
    return this.countersService.findOne(id);
  }

  @Patch('counters/:id/staff')
  assignStaff(
    @Param('id') id: string,
    @Body() dto: AssignCounterStaffDto,
  ) {
    return this.countersService.assignStaff(
      id,
      dto.staffId,
    );
  }

  @Delete('counters/:id/staff')
  removeStaff(@Param('id') id: string) {
    return this.countersService.removeStaff(id);
  }

  @Patch('counters/:id/status')
  updateStatus(
    @Param('id') id: string,
    @Body() dto: UpdateCounterStatusDto,
  ) {
    return this.countersService.updateStatus(
      id,
      dto.isActive,
    );
  }
}