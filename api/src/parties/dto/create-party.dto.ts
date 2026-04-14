import { IsEnum, IsOptional, IsString, MaxLength } from 'class-validator';
import { PartyType } from '../entities/party.entity';

export class CreatePartyDto {
  @IsString()
  @MaxLength(32)
  code: string;

  @IsString()
  @MaxLength(255)
  name: string;

  @IsEnum(PartyType)
  type: PartyType;

  @IsOptional()
  @IsString()
  @MaxLength(16)
  gstin?: string;

  @IsOptional()
  @IsString()
  address?: string;
}
