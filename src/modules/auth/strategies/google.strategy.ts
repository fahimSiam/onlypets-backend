import { PassportStrategy } from '@nestjs/passport';
import { Strategy, VerifyCallback } from 'passport-google-oauth20';
import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

@Injectable()
export class GoogleStrategy extends PassportStrategy(Strategy, 'google') {
  constructor(config: ConfigService) {
    super({
      clientID: config.get('GOOGLE_CLIENT_ID') || 'NOT_CONFIGURED',
      clientSecret: config.get('GOOGLE_CLIENT_SECRET') || 'NOT_CONFIGURED',
      callbackURL: config.get('GOOGLE_CALLBACK_URL') || 'http://localhost:3000/auth/google/callback',
      scope: ['email', 'profile'],
    });
  }

  validate(accessToken: string, refreshToken: string, profile: any, done: VerifyCallback) {
    const { emails, photos, displayName } = profile;
    done(null, {
      googleId: profile.id,
      email: emails[0].value,
      displayName,
      avatarUrl: photos[0]?.value,
    });
  }
}
