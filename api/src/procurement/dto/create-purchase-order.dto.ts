import { Type } from 'class-transformer';
import {
  ArrayMinSize,
  IsArray,
  IsDateString,
  IsInt,
  IsNumberString,
  IsOptional,
  IsString,
  ValidateNested,
} from 'class-validator';

export class PurchaseOrderLineInputDto {
  @Type(() => Number)
  @IsInt()
  itemId: number;

  @IsNumberString()
  qtyOrdered: string;

  @IsOptional()
  @IsNumberString()
  unitPrice?: string;
}

export class CreatePurchaseOrderDto {
  @IsString()
  poNumber: string;

  @Type(() => Number)
  @IsInt()
  supplierId: number;

  @IsDateString()
  orderDate: string;

  @IsArray()
  @ArrayMinSize(1)
  @ValidateNested({ each: true })
  @Type(() => PurchaseOrderLineInputDto)
  lines: PurchaseOrderLineInputDto[];
}
