// import { Injectable } from '@nestjs/common';

// @Injectable()
// export class UsersService {}



import {
  Injectable,
  ConflictException,
} from '@nestjs/common';

import { PrismaService } from '../prisma/prisma.service';
import { RegisterDto } from './dto/register.dto';
import * as bcrypt from 'bcrypt';

@Injectable()
export class UsersService {
  constructor(private prisma: PrismaService) {}

  // async register(registerDto: RegisterDto) {
  //   const { fullName, email, password } = registerDto;

  //   // Check if email already exists
  //   const existingUser = await this.prisma.user.findUnique({
  //     where: { email },
  //   });

  //   if (existingUser) {
  //     throw new ConflictException('Email already exists');
  //   }

  //   // Hash password
  //   const hashedPassword = await bcrypt.hash(password, 10);

  //   // Create new user
  //   const user = await this.prisma.user.create({
  //     data: {
  //       fullName,
  //       email,
  //       password: hashedPassword,
  //     },
  //     select: {
  //       id: true,
  //       fullName: true,
  //       email: true,
  //       role: true,
  //       createdAt: true,
  //     },
  //   });

  //   return {
  //     message: 'User registered successfully',
  //     user,
  //   };
  // }


async register(registerDto: RegisterDto) {
  const { fullName, email, phone, password } = registerDto;

  // Check if email already exists
  const existingUser = await this.prisma.user.findUnique({
    where: { email },
  });

  if (existingUser) {
    throw new ConflictException('Email already exists');
  }

  // Check if phone already exists
  const existingPhone = await this.prisma.user.findUnique({
    where: { phone },
  });

  if (existingPhone) {
    throw new ConflictException('Phone number already exists');
  }

  // Hash password
  const hashedPassword = await bcrypt.hash(password, 10);

  // Create new user
  const user = await this.prisma.user.create({
    data: {
      fullName,
      email,
      phone,
      password: hashedPassword,
    },
    select: {
      id: true,
      fullName: true,
      email: true,
      phone: true,
      role: true,
      createdAt: true,
    },
  });

  return {
    message: 'User registered successfully',
    user,
  };
}


  async findByEmail(email: string) {
  return this.prisma.user.findUnique({
    where: { email },
  });
}
}
