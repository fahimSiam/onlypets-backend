import { IsString, IsNotEmpty } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class GoogleLoginDto {
  @ApiProperty({
    description: 'Google ID token (JWT) obtained on-device via expo-auth-session',
  })
  @IsString()
  @IsNotEmpty()
  idToken: string;
}
