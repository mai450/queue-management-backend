
import {
  IsEmail,
  IsNotEmpty,
  IsString,
  MinLength,
  MaxLength,
  Matches,
} from 'class-validator';

export class RegisterDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  fullName: string;

  @IsEmail()
  @IsNotEmpty()
  email: string;

  @IsString()
  @IsNotEmpty()
  @Matches(/^(?:\+20|0)?1[0125][0-9]{8}$/, {
    message: 'Please enter a valid Egyptian phone number',
  })
  phone: string;

  @IsString()
  @MinLength(8)
  @MaxLength(64)
  password: string;
}
