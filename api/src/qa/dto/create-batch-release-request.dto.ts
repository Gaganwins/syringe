import { Type } from 'class-transformer';
import { IsInt } from 'class-validator';

export class CreateBatchReleaseRequestDto {
  @Type(() => Number)
  @IsInt()
  inventoryLotId: number;
}
