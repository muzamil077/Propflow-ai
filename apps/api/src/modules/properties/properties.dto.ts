import { PartialType } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsArray,
  IsBoolean,
  IsDateString,
  IsIn,
  IsInt,
  IsNumber,
  IsOptional,
  IsString,
  Min,
  MinLength,
} from 'class-validator';
import {
  PROPERTY_PURPOSES,
  PROPERTY_STATUSES,
  PROPERTY_TYPES,
  type PropertyPurpose,
  type PropertyStatus,
  type PropertyType,
} from '@propflow/shared';

export class CreatePropertyDto {
  @IsString()
  @MinLength(4)
  title!: string;

  @IsString()
  @MinLength(10)
  description!: string;

  @IsIn(PROPERTY_PURPOSES)
  purpose!: PropertyPurpose;

  @IsIn(PROPERTY_TYPES)
  type!: PropertyType;

  @IsOptional()
  @IsIn(PROPERTY_STATUSES)
  status?: PropertyStatus;

  @IsNumber()
  @Min(1)
  priceAed!: number;

  @IsOptional()
  @IsInt()
  @Min(0)
  bedrooms?: number;

  @IsOptional()
  @IsInt()
  @Min(0)
  bathrooms?: number;

  @IsOptional()
  @IsInt()
  @Min(0)
  sizeSqft?: number;

  @IsString()
  community!: string;

  @IsOptional()
  @IsString()
  address?: string;

  @IsOptional()
  @IsString()
  city?: string;

  @IsOptional()
  @IsNumber()
  latitude?: number;

  @IsOptional()
  @IsNumber()
  longitude?: number;

  @IsOptional()
  @IsBoolean()
  featured?: boolean;

  @IsOptional()
  @IsBoolean()
  furnished?: boolean;

  @IsOptional()
  @IsBoolean()
  isNewProject?: boolean;

  @IsOptional()
  @IsString()
  developerName?: string;

  @IsOptional()
  @IsDateString()
  handoverAt?: string;

  @IsOptional()
  @IsString()
  externalRef?: string;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  images?: string[];

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  features?: string[];
}

export class UpdatePropertyDto extends PartialType(CreatePropertyDto) {}

export class UpdatePropertyStatusDto {
  @IsIn(PROPERTY_STATUSES)
  status!: PropertyStatus;

  @IsOptional()
  @IsString()
  note?: string;
}

export class UpdateFeaturedDto {
  @IsBoolean()
  featured!: boolean;

  @IsOptional()
  @IsInt()
  @Min(1)
  days?: number;
}

export class PropertyQueryDto {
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
  @IsIn(PROPERTY_STATUSES)
  status?: PropertyStatus;

  @IsOptional()
  @IsIn(PROPERTY_PURPOSES)
  purpose?: PropertyPurpose;

  @IsOptional()
  @IsIn(PROPERTY_TYPES)
  type?: PropertyType;

  @IsOptional()
  @IsString()
  community?: string;
}
