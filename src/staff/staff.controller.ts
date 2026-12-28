import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Post,
  UseGuards,
} from '@nestjs/common';

import { StaffService } from './staff.service';
import { CreateStaffDto } from './dto/create-staff.dto';

import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles/roles.guard';
import { Roles } from '../auth/decorators/roles/roles.decorator';

import { UserRole } from '@prisma/client';

@Controller('staff')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(UserRole.ADMIN)
export class StaffController {
  constructor(
    private readonly staffService: StaffService,
  ) {}

  @Post()
  create(@Body() dto: CreateStaffDto) {
    return this.staffService.create(dto);
  }

  @Get()
  findAll() {
    return this.staffService.findAll();
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.staffService.findOne(id);
  }

  @Post(':staffId/branches/:branchId')
  assignToBranch(
    @Param('staffId') staffId: string,
    @Param('branchId') branchId: string,
  ) {
    return this.staffService.assignToBranch(
      staffId,
      branchId,
    );
  }

  @Delete(':staffId/branches/:branchId')
  removeFromBranch(
    @Param('staffId') staffId: string,
    @Param('branchId') branchId: string,
  ) {
    return this.staffService.removeFromBranch(
      staffId,
      branchId,
    );
  }
}