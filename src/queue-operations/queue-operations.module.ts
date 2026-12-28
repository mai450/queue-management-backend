import { Module } from '@nestjs/common';

import { QueueOperationsController } from './queue-operations.controller';
import { QueueOperationsService } from './queue-operations.service';
import { RealtimeModule } from '../realtime/realtime.module';
import { PrismaModule } from '../prisma/prisma.module';
import { AuthModule } from '../auth/auth.module';
import { RolesGuard } from '../auth/guards/roles/roles.guard';

@Module({
  imports: [PrismaModule, AuthModule,RealtimeModule],
  controllers: [QueueOperationsController],
  providers: [QueueOperationsService, RolesGuard],
})
export class QueueOperationsModule {}