import { IsOptional, IsString, MaxLength } from 'class-validator';

export class ReviewBatchReleaseDto {
  @IsOptional()
  @IsString()
  @MaxLength(2000)
  reviewNotes?: string;
}
