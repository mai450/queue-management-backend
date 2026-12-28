import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';

import { QueueOperationsService } from './queue-operations.service';

import { CallNextDto } from './dto/call-next.dto';

import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles/roles.guard';
import { Roles } from '../auth/decorators/roles/roles.decorator';

import { UserRole } from '@prisma/client';

@Controller('queue')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(UserRole.STAFF)
export class QueueOperationsController {
  constructor(
    private readonly queueService: QueueOperationsService,
  ) {}

  @Post('call-next')
  callNext(
    @Body() dto: CallNextDto,
    @Req() request: any,
  ) {
    return this.queueService.callNext(
      request.user.id,
      dto.counterId,
    );
  }

  @Get('current')
  getCurrentTicket(
    @Query('counterId') counterId: string,
    @Req() request: any,
  ) {
    return this.queueService.getCurrentTicket(
      request.user.id,
      counterId,
    );
  }

  @Patch('tickets/:ticketId/start')
  startServing(
    @Param('ticketId') ticketId: string,
    @Req() request: any,
  ) {
    return this.queueService.startServing(
      ticketId,
      request.user.id,
    );
  }

  @Patch('tickets/:ticketId/complete')
  complete(
    @Param('ticketId') ticketId: string,
    @Req() request: any,
  ) {
    return this.queueService.complete(
      ticketId,
      request.user.id,
    );
  }

  @Patch('tickets/:ticketId/skip')
  skip(
    @Param('ticketId') ticketId: string,
    @Req() request: any,
  ) {
    return this.queueService.skip(
      ticketId,
      request.user.id,
    );
  }

  @Patch('tickets/:ticketId/cancel')
  cancel(
    @Param('ticketId') ticketId: string,
    @Req() request: any,
  ) {
    return this.queueService.cancel(
      ticketId,
      request.user.id,
    );
  }
}