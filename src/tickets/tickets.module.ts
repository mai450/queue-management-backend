import { Module } from '@nestjs/common';

import { TicketsController } from './tickets.controller';

import { TicketsService } from './tickets.service';

import { PrismaModule } from '../prisma/prisma.module';

import { AuthModule } from '../auth/auth.module';

import { RolesGuard } from '../auth/guards/roles/roles.guard';

@Module({
  imports: [
    PrismaModule,
    AuthModule,
  ],

  controllers: [
    TicketsController,
  ],

  providers: [
    TicketsService,
    RolesGuard,
  ],
})
export class TicketsModule {}