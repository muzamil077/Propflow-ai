import { Type } from 'class-transformer';
import {
  ArrayMinSize,
  IsArray,
  IsBoolean,
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  Min,
  ValidateNested,
} from 'class-validator';
import { CHANNELS, type Channel } from '@propflow/shared';

export class FollowUpStepDto {
  @IsInt()
  @Min(1)
  day!: number;

  @IsString()
  name!: string;

  @IsString()
  subject!: string;

  @IsString()
  body!: string;

  @IsOptional()
  @IsIn(CHANNELS)
  channel?: Channel;

  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}

export class UpdateFollowUpStepsDto {
  @IsArray()
  @ArrayMinSize(1)
  @ValidateNested({ each: true })
  @Type(() => FollowUpStepDto)
  steps!: FollowUpStepDto[];
}
