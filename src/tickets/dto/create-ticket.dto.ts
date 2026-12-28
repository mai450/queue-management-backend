import {
  IsNotEmpty,
  IsUUID,
} from 'class-validator';

export class CreateTicketDto {
  @IsUUID()
  @IsNotEmpty()
  branchId: string;

  @IsUUID()
  @IsNotEmpty()
  serviceId: string;
}