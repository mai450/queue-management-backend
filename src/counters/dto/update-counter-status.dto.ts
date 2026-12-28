import { IsBoolean } from 'class-validator';

export class UpdateCounterStatusDto {
  @IsBoolean()
  isActive: boolean;
}