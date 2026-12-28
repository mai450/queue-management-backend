import { Module } from '@nestjs/common';

import { BranchesController } from './branches.controller';
import { BranchesService } from './branches.service';
import { PrismaModule } from '../prisma/prisma.module';
import { AuthModule } from '../auth/auth.module';
import { RolesGuard } from '../auth/guards//roles/roles.guard';

@Module({
  imports: [PrismaModule, AuthModule],
  controllers: [BranchesController],
  providers: [BranchesService, RolesGuard],
})
export class BranchesModule {}