import {
  IsNotEmpty,
  IsUUID,
} from 'class-validator';

export class AssignCounterStaffDto {
  @IsUUID()
  @IsNotEmpty()
  staffId: string;
}