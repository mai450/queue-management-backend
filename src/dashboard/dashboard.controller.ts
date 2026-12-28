
import {
  Controller,
  Get,
  Param,
  Query,
  Req,
  UseGuards,
  ParseUUIDPipe,
} from '@nestjs/common';

import { DashboardService } from './dashboard.service';

import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles/roles.guard';
import { Roles } from '../auth/decorators/roles/roles.decorator';

import { UserRole } from '@prisma/client';

@Controller('dashboard')
@UseGuards(JwtAuthGuard, RolesGuard)
export class DashboardController {
  constructor(
    private readonly dashboardService: DashboardService,
  ) {}

  // Customer Dashboard
  @Get('customer/tickets/:ticketId')
  @Roles(UserRole.CUSTOMER)
  getCustomerDashboard(
    @Param('ticketId', ParseUUIDPipe) ticketId: string,
    @Req() request: any,
  ) {
    return this.dashboardService.getCustomerDashboard(
      request.user.id,
      ticketId,
    );
  }

  // Staff Dashboard
  @Get('staff')
  @Roles(UserRole.STAFF)
  getStaffDashboard(
    @Query('counterId') counterId: string,
    @Req() request: any,
  ) {
    return this.dashboardService.getStaffDashboard(
      request.user.id,
      counterId,
    );
  }

  // Admin Dashboard
  @Get('admin')
  @Roles(UserRole.ADMIN)
  getAdminDashboard(
    @Query('branchId') branchId?: string,
  ) {
    return this.dashboardService.getAdminDashboard(
      branchId,
    );
  }
}
