import {
  IsInt,
  IsNumberString,
  IsOptional,
  IsString,
  MaxLength,
} from 'class-validator';
import { Type } from 'class-transformer';

export class ReceiveStockDto {
  @Type(() => Number)
  @IsInt()
  itemId: number;

  @Type(() => Number)
  @IsInt()
  locationId: number;

  @IsString()
  @MaxLength(64)
  lotNumber: string;

  @IsNumberString()
  quantity: string;

  @IsOptional()
  @IsString()
  notes?: string;
}
