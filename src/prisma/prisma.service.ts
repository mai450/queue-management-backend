

import {
  Injectable,
  OnModuleInit,
  OnModuleDestroy,
} from '@nestjs/common';

import { PrismaClient } from '@prisma/client';

@Injectable()
export class PrismaService
  extends PrismaClient
  implements OnModuleInit, OnModuleDestroy
{
  constructor() {
    super();
    console.log('PrismaService was created!');
  }

  async onModuleInit() {
    console.log('Trying to connect to database...');

    await this.$connect();

    console.log('Database connected successfully!');
  }

  async onModuleDestroy() {
    await this.$disconnect();
  }
}
