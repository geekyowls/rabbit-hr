import { ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsIn,
  IsNotEmpty,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
} from 'class-validator';
import { AGENCY_SIZES, type AgencySize } from '@boilerplate/core';

export class UpdateOnboardingContextBodyDto {
  @ApiPropertyOptional({ enum: AGENCY_SIZES })
  @IsOptional()
  @IsIn(AGENCY_SIZES)
  agencySize?: AgencySize;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  @MaxLength(200)
  organizationName?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  @MaxLength(20)
  phone?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(8)
  phoneCountryCode?: string;

  @ApiPropertyOptional({
    description: 'ISO 3166 alpha-2 country detected in the browser',
  })
  @IsOptional()
  @Matches(/^[A-Za-z]{2}$/)
  country?: string;

  @ApiPropertyOptional({ description: 'IANA timezone detected in the browser' })
  @IsOptional()
  @IsString()
  @MaxLength(64)
  timezone?: string;

  @ApiPropertyOptional({
    description: 'Agency website guessed from a work email domain',
  })
  @IsOptional()
  @IsString()
  @MaxLength(200)
  website?: string;
}
