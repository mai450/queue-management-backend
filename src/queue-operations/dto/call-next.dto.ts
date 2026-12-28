import { IsNotEmpty, IsUUID } from 'class-validator';

export class CallNextDto {
  @IsUUID()
  @IsNotEmpty()
  counterId: string;
}