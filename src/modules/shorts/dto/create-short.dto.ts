import { ApiProperty } from '@nestjs/swagger';
import {
  IsString,
  IsOptional,
  IsArray,
  MaxLength,
  IsNumber,
  IsUUID,
} from 'class-validator';

export class CreateShortDto {
  @ApiProperty()
  @IsString()
  cloudflareVideoId: string;

  @ApiProperty()
  @IsString()
  thumbnailUrl: string;

  @ApiProperty({ required: false, maxLength: 2200 })
  @IsOptional()
  @IsString()
  @MaxLength(2200)
  caption?: string;

  @ApiProperty({ required: false, type: [String] })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  hashtags?: string[];

  @ApiProperty({ required: false })
  @IsOptional()
  @IsNumber()
  duration?: number;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsUUID()
  petId?: string;
}
