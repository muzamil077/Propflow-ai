import { Type } from 'class-transformer';
import {
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  MaxLength,
  Min,
  MinLength,
} from 'class-validator';
import {
  LEAD_STATUSES,
  LEAD_TEMPERATURES,
  type LeadStatus,
  type LeadTemperature,
} from '@propflow/shared';

export class LeadQueryDto {
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  pageSize?: number;

  @IsOptional()
  @IsString()
  search?: string;

  @IsOptional()
  @IsIn(LEAD_STATUSES)
  status?: LeadStatus;

  @IsOptional()
  @IsIn(LEAD_TEMPERATURES)
  temperature?: LeadTemperature;

  @IsOptional()
  @IsString()
  assignedToId?: string;

  @IsOptional()
  @IsIn(['score', 'recent'])
  sort?: 'score' | 'recent';
}

export class UpdateLeadStatusDto {
  @IsIn(LEAD_STATUSES)
  status!: LeadStatus;

  @IsOptional()
  @IsString()
  reason?: string;
}

export class AssignLeadDto {
  @IsString()
  agentId!: string;

  @IsOptional()
  @IsString()
  reason?: string;
}

export class AddLeadNoteDto {
  @IsString()
  @MinLength(1)
  @MaxLength(4000)
  body!: string;
}

export class SendLeadMessageDto {
  @IsString()
  @MinLength(1)
  @MaxLength(2000)
  content!: string;
}
