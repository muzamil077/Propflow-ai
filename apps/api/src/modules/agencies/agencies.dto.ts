import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  IsArray,
  IsBoolean,
  IsEmail,
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  Matches,
  Max,
  Min,
  MinLength,
  ValidateNested,
} from 'class-validator';
import { TEAM_ROLES, type TeamRole } from '@propflow/shared';

const TIME = /^([01]\d|2[0-3]):[0-5]\d$/;

export class UpdateAgencyDto {
  @IsOptional()
  @IsString()
  @MinLength(2)
  name?: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsOptional()
  @IsString()
  phone?: string;

  @IsOptional()
  @IsEmail()
  email?: string;

  @IsOptional()
  @IsString()
  website?: string;

  @IsOptional()
  @IsString()
  address?: string;

  @IsOptional()
  @IsString()
  city?: string;

  @IsOptional()
  @IsArray()
  @ArrayMaxSize(30)
  @IsString({ each: true })
  areasServed?: string[];

  @IsOptional()
  @Matches(/^#[0-9a-fA-F]{6}$/)
  brandColor?: string;

  @IsOptional()
  @IsString()
  logoUrl?: string;
}

export class UpdateAgencySettingsDto {
  @IsOptional()
  @IsBoolean()
  quietHoursEnabled?: boolean;

  @IsOptional()
  @Matches(TIME)
  quietHoursStart?: string;

  @IsOptional()
  @Matches(TIME)
  quietHoursEnd?: string;

  @IsOptional()
  @IsInt()
  @Min(15)
  @Max(240)
  viewingDurationMinutes?: number;

  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(120)
  bufferMinutes?: number;

  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(12)
  maxFollowUps?: number;

  @IsOptional()
  @IsArray()
  @ArrayMaxSize(12)
  @IsInt({ each: true })
  followUpDays?: number[];

  @IsOptional()
  @IsBoolean()
  autoAssign?: boolean;

  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(100)
  hotLeadThreshold?: number;

  @IsOptional()
  @IsString()
  consentText?: string;
}

export class InviteMemberDto {
  @IsEmail()
  email!: string;

  @IsIn(TEAM_ROLES)
  role!: TeamRole;

  @IsOptional()
  @IsString()
  title?: string;
}

export class UpdateMemberDto {
  @IsOptional()
  @IsIn(TEAM_ROLES)
  role?: TeamRole;

  @IsOptional()
  @IsBoolean()
  isActive?: boolean;

  @IsOptional()
  @IsString()
  title?: string;
}

export class UpdateAvailabilityExceptionsDto {
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => AvailabilityExceptionDto)
  exceptions!: AvailabilityExceptionDto[];
}

export class AvailabilityExceptionDto {
  @IsString()
  date!: string;

  @IsOptional()
  @IsBoolean()
  isAvailable?: boolean;

  @IsOptional()
  @Matches(TIME)
  startTime?: string;

  @IsOptional()
  @Matches(TIME)
  endTime?: string;

  @IsOptional()
  @IsString()
  reason?: string;
}
