import {
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import axios from 'axios';
import { UsersService } from '../users/users.service';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';
import { User } from '../users/entities/user.entity';

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
  user: import('../users/entities/user.entity').User;
}

@Injectable()
export class AuthService {
  constructor(
    private readonly usersService: UsersService,
    private readonly jwtService: JwtService,
    private readonly config: ConfigService,
  ) {}

  async register(dto: RegisterDto) {
    const user = await this.usersService.create({
      email: dto.email,
      username: dto.username,
      password: dto.password,
      displayName: dto.displayName,
    });
    return this.issueTokens(user);
  }

  async login(dto: LoginDto) {
    const user = await this.usersService.findByEmail(dto.email);
    if (!user || !user.passwordHash) {
      throw new UnauthorizedException('Invalid credentials');
    }
    const valid = await this.usersService.validatePassword(user, dto.password);
    if (!valid) throw new UnauthorizedException('Invalid credentials');
    return this.issueTokens(user);
  }

  async loginWithGoogle(googleUser: {
    googleId: string;
    email: string;
    displayName: string;
    avatarUrl: string;
  }) {
    let user = await this.usersService.findByGoogleId(googleUser.googleId);
    if (!user) {
      const username = googleUser.email.split('@')[0].replace(/[^a-zA-Z0-9_.]/g, '_');
      user = await this.usersService.create({
        email: googleUser.email,
        username: username + '_' + Math.floor(Math.random() * 1000),
        googleId: googleUser.googleId,
        displayName: googleUser.displayName,
        avatarUrl: googleUser.avatarUrl,
      });
    }
    return this.issueTokens(user);
  }

  /**
   * Mobile / native Google sign-in. The app obtains a Google ID token on-device
   * (via expo-auth-session) and sends it here. We verify it against Google,
   * check the audience matches one of our OAuth client IDs, then issue our JWTs.
   *
   * Verification uses Google's tokeninfo endpoint — no extra dependency. For
   * higher scale, swap to local signature verification via google-auth-library.
   */
  async loginWithGoogleIdToken(idToken: string): Promise<AuthTokens> {
    let payload: {
      aud: string;
      sub: string;
      email?: string;
      email_verified?: string | boolean;
      name?: string;
      picture?: string;
      exp?: string | number;
    };

    try {
      const { data } = await axios.get(
        'https://oauth2.googleapis.com/tokeninfo',
        { params: { id_token: idToken } },
      );
      payload = data;
    } catch {
      throw new UnauthorizedException('Invalid Google token');
    }

    if (!payload?.sub || !payload.email) {
      throw new UnauthorizedException('Invalid Google token');
    }

    // Audience check: the token's `aud` must be one of our configured client IDs.
    const allowed = [
      this.config.get<string>('GOOGLE_CLIENT_ID', ''),
      ...this.config
        .get<string>('GOOGLE_ALLOWED_AUDIENCES', '')
        .split(',')
        .map((s) => s.trim()),
    ].filter(Boolean);
    if (allowed.length && !allowed.includes(payload.aud)) {
      throw new UnauthorizedException('Google token audience mismatch');
    }

    return this.loginWithGoogle({
      googleId: payload.sub,
      email: payload.email,
      displayName: payload.name ?? payload.email.split('@')[0],
      avatarUrl: payload.picture ?? '',
    });
  }

  async refresh(userId: string): Promise<AuthTokens> {
    const user = await this.usersService.findById(userId);
    return this.issueTokens(user);
  }

  private issueTokens(user: User): AuthTokens {
    const payload = { sub: user.id, email: user.email };
    return {
      accessToken: this.jwtService.sign(payload, {
        secret: this.config.get<string>('JWT_SECRET', ''),
        expiresIn: this.config.get<string>('JWT_EXPIRES_IN', '15m'),
      }),
      refreshToken: this.jwtService.sign(payload, {
        secret: this.config.get<string>('JWT_REFRESH_SECRET', ''),
        expiresIn: this.config.get<string>('JWT_REFRESH_EXPIRES_IN', '7d'),
      }),
      user,
    };
  }
}
