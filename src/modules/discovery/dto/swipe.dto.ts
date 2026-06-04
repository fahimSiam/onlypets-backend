import { ApiProperty } from '@nestjs/swagger';
import { IsEnum, IsUUID } from 'class-validator';
import { SwipeAction } from '../entities/swipe-profile.entity';

export class SwipeDto {
  @ApiProperty()
  @IsUUID()
  targetId: string;

  @ApiProperty({ enum: SwipeAction })
  @IsEnum(SwipeAction)
  action: SwipeAction;
}
