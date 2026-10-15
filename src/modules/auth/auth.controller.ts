import { Controller, Post, Body, UseGuards, Get, Req } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { ApiTags, ApiBearerAuth } from '@nestjs/swagger';
import { Public } from '../../common/decorators/public.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { AuthService, AuthTokens } from './auth.service';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';
import { GoogleLoginDto } from './dto/google-login.dto';

@ApiTags('auth')
@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Public()
  @Post('register')
  async register(@Body() dto: RegisterDto): Promise<{ data: AuthTokens }> {
    return this.authService.register(dto).then((data) => ({ data }));
  }

  @Public()
  @Post('login')
  async login(@Body() dto: LoginDto): Promise<{ data: AuthTokens }> {
    return this.authService.login(dto).then((data) => ({ data }));
  }

  @Public()
  @Post('refresh')
  @UseGuards(AuthGuard('jwt-refresh'))
  async refresh(
    @CurrentUser('userId') userId: string,
  ): Promise<{ data: AuthTokens }> {
    return this.authService.refresh(userId).then((data) => ({ data }));
  }

  @Public()
  @Post('google/mobile')
  async googleMobile(
    @Body() dto: GoogleLoginDto,
  ): Promise<{ data: AuthTokens }> {
    return this.authService
      .loginWithGoogleIdToken(dto.idToken)
      .then((data) => ({ data }));
  }

  @Public()
  @Get('google')
  @UseGuards(AuthGuard('google'))
  googleAuth() {
    // Redirects to Google (web OAuth flow)
  }

  @Public()
  @Get('google/callback')
  @UseGuards(AuthGuard('google'))
  async googleCallback(@Req() req: any): Promise<{ data: AuthTokens }> {
    return this.authService
      .loginWithGoogle(req.user)
      .then((data) => ({ data }));
  }
}
