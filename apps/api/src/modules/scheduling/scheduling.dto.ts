import { Type } from 'class-transformer';
import {
  ArrayMinSize,
  IsArray,
  IsDateString,
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  Matches,
  Max,
  Min,
  ValidateNested,
} from 'class-validator';
import { VIEWING_STATUSES, type ViewingStatus } from '@propflow/shared';

export class AvailabilitySlotDto {
  @IsInt()
  @Min(0)
  @Max(6)
  dayOfWeek!: number;

  @Matches(/^([01]\d|2[0-3]):[0-5]\d$/)
  startTime!: string;

  @Matches(/^([01]\d|2[0-3]):[0-5]\d$/)
  endTime!: string;
}

export class SetAvailabilityDto {
  @IsArray()
  @ArrayMinSize(1)
  @ValidateNested({ each: true })
  @Type(() => AvailabilitySlotDto)
  slots!: AvailabilitySlotDto[];
}

export class BookViewingDto {
  @IsString()
  leadId!: string;

  @IsString()
  propertyId!: string;

  @IsOptional()
  @IsString()
  agentId?: string;

  @IsDateString()
  startsAt!: string;

  @IsOptional()
  @IsString()
  notes?: string;
}

export class RescheduleViewingDto {
  @IsDateString()
  startsAt!: string;
}

export class UpdateViewingStatusDto {
  @IsIn(VIEWING_STATUSES)
  status!: ViewingStatus;

  @IsOptional()
  @IsString()
  notes?: string;
}
