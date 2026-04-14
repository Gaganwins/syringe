import { Type } from 'class-transformer';
import {
  IsInt,
  IsNumberString,
  IsOptional,
  IsString,
  MaxLength,
} from 'class-validator';

export class CreateProductionOrderDto {
  @IsString()
  @MaxLength(64)
  orderNumber: string;

  @Type(() => Number)
  @IsInt()
  finishedGoodItemId: number;

  @IsNumberString()
  plannedQty: string;

  @IsString()
  @MaxLength(64)
  batchNumber: string;

  @IsOptional()
  @IsString()
  notes?: string;
}
