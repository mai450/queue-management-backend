import {
  Body,
  Controller,
  Get,
  Param,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';

import { TicketsService } from './tickets.service';

import { CreateTicketDto } from './dto/create-ticket.dto';

import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';

import { RolesGuard } from '../auth/guards/roles/roles.guard';

import { Roles } from '../auth/decorators/roles/roles.decorator';

import { UserRole } from '@prisma/client';

@Controller('tickets')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(UserRole.CUSTOMER)
export class TicketsController {
  constructor(
    private readonly ticketsService: TicketsService,
  ) {}

  // Create a new ticket
  @Post()
  create(
    @Body() createTicketDto: CreateTicketDto,
    @Req() request: any,
  ) {
    return this.ticketsService.create(
      request.user.id,
      createTicketDto,
    );
  }

  // Get logged-in user's tickets
  @Get('my')
  findMyTickets(@Req() request: any) {
    return this.ticketsService.findMyTickets(
      request.user.id,
    );
  }

  // Get ticket details
  @Get(':id')
  findOne(
    @Param('id') id: string,
    @Req() request: any,
  ) {
    return this.ticketsService.findOne(
      id,
      request.user.id,
    );
  }
}