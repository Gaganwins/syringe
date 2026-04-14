import { Type } from 'class-transformer';
import {
  ArrayMinSize,
  IsArray,
  IsInt,
  IsNumberString,
  ValidateNested,
} from 'class-validator';

export class ConsumptionLineDto {
  @Type(() => Number)
  @IsInt()
  inventoryLotId: number;

  @IsNumberString()
  quantity: string;
}

export class CompleteProductionDto {
  @IsArray()
  @ArrayMinSize(1)
  @ValidateNested({ each: true })
  @Type(() => ConsumptionLineDto)
  consumptions: ConsumptionLineDto[];

  @IsNumberString()
  outputQty: string;

  @Type(() => Number)
  @IsInt()
  fgLocationId: number;
}
