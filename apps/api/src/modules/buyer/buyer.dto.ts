import { IsBoolean, IsOptional, IsString, MaxLength, MinLength } from 'class-validator';

export class AddFavoriteDto {
  @IsString()
  propertyId!: string;
}

export class UpdateBuyerProfileDto {
  @IsOptional()
  @IsString()
  @MinLength(2)
  @MaxLength(80)
  name?: string;

  @IsOptional()
  @IsString()
  @MaxLength(30)
  phone?: string;
}

export class BuyerSavedSearchAlertsDto {
  @IsBoolean()
  alertsEnabled!: boolean;
}
