import { Module } from '@nestjs/common';

import { CountersController } from './counters.controller';
import { CountersService } from './counters.service';

import { PrismaModule } from '../prisma/prisma.module';
import { AuthModule } from '../auth/auth.module';
import { RolesGuard } from '../auth/guards/roles/roles.guard';

@Module({
  imports: [PrismaModule, AuthModule],
  controllers: [CountersController],
  providers: [CountersService, RolesGuard],
})
export class CountersModule {}