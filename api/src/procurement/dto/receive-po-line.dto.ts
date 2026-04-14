import { Type } from 'class-transformer';
import {
  IsInt,
  IsNumberString,
  IsOptional,
  IsString,
  MaxLength,
} from 'class-validator';

export class ReceivePoLineDto {
  @Type(() => Number)
  @IsInt()
  lineId: number;

  @IsNumberString()
  qty: string;

  @IsString()
  @MaxLength(64)
  lotNumber: string;

  @Type(() => Number)
  @IsInt()
  locationId: number;

  @IsOptional()
  @IsString()
  notes?: string;
}
