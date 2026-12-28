import {
  IsNotEmpty,
  IsString,
  MaxLength,
} from 'class-validator';

export class CreateCounterDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(50)
  name: string;
}