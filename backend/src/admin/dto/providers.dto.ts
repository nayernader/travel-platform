import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsIn, IsInt, IsOptional, IsString, MaxLength, Min } from 'class-validator';

export class ListProvidersDto {
  @ApiProperty({ enum: ['airline', 'hotel'] })
  @IsIn(['airline', 'hotel'])
  type: 'airline' | 'hotel';

  @ApiPropertyOptional({ description: 'Search in name (and code for airlines)' })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  search?: string;

  @ApiPropertyOptional({ default: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page?: number;
}
