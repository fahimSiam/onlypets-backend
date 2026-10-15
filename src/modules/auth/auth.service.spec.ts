import { Test, TestingModule } from '@nestjs/testing';
import { UnauthorizedException, ConflictException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import axios from 'axios';
import { AuthService } from './auth.service';
import { UsersService } from '../users/users.service';
import { SubscriptionStatus } from '../users/entities/user.entity';

jest.mock('axios');
const mockedAxios = axios as jest.Mocked<typeof axios>;

const mockUser = {
  id: 'user-uuid-1',
  email: 'test@onlypets.app',
  username: 'testuser',
  passwordHash: '$2b$10$hashedpassword',
  isActive: true,
  subscriptionStatus: SubscriptionStatus.TRIAL,
  trialStartedAt: new Date(),
  totalPoints: 0,
  currentStreak: 0,
};

const mockUsersService = {
  create: jest.fn(),
  findByEmail: jest.fn(),
  findById: jest.fn(),
  findByGoogleId: jest.fn(),
  validatePassword: jest.fn(),
};

const mockJwtService = {
  sign: jest.fn().mockReturnValue('mock.jwt.token'),
};

const mockConfigService = {
  get: jest.fn().mockImplementation((key: string, def?: string) => def ?? 'test-secret'),
};

describe('AuthService', () => {
  let service: AuthService;

  beforeEach(async () => {
    jest.clearAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AuthService,
        { provide: UsersService, useValue: mockUsersService },
        { provide: JwtService, useValue: mockJwtService },
        { provide: ConfigService, useValue: mockConfigService },
      ],
    }).compile();
    service = module.get<AuthService>(AuthService);
  });

  describe('register', () => {
    it('creates a user and returns token pair', async () => {
      mockUsersService.create.mockResolvedValue(mockUser);
      const result = await service.register({
        email: 'test@onlypets.app',
        username: 'testuser',
        password: 'password123',
      });
      expect(mockUsersService.create).toHaveBeenCalledWith(
        expect.objectContaining({ email: 'test@onlypets.app' }),
      );
      expect(result).toHaveProperty('accessToken');
      expect(result).toHaveProperty('refreshToken');
      expect(result).toHaveProperty('user');
    });

    it('propagates ConflictException when email is taken', async () => {
      mockUsersService.create.mockRejectedValue(new ConflictException('Email or username already taken'));
      await expect(
        service.register({ email: 'taken@test.com', username: 'taken', password: 'pass1234' }),
      ).rejects.toThrow(ConflictException);
    });
  });

  describe('login', () => {
    it('returns tokens when credentials are valid', async () => {
      mockUsersService.findByEmail.mockResolvedValue(mockUser);
      mockUsersService.validatePassword.mockResolvedValue(true);
      const result = await service.login({ email: mockUser.email, password: 'correct' });
      expect(result).toHaveProperty('accessToken', 'mock.jwt.token');
      expect(result).toHaveProperty('refreshToken', 'mock.jwt.token');
      expect(result.user).toEqual(mockUser);
    });

    it('throws UnauthorizedException for wrong password', async () => {
      mockUsersService.findByEmail.mockResolvedValue(mockUser);
      mockUsersService.validatePassword.mockResolvedValue(false);
      await expect(
        service.login({ email: mockUser.email, password: 'wrong' }),
      ).rejects.toThrow(UnauthorizedException);
    });

    it('throws UnauthorizedException for unknown email', async () => {
      mockUsersService.findByEmail.mockResolvedValue(null);
      await expect(
        service.login({ email: 'nobody@test.com', password: 'anything' }),
      ).rejects.toThrow(UnauthorizedException);
    });

    it('throws UnauthorizedException for OAuth-only account with no password', async () => {
      mockUsersService.findByEmail.mockResolvedValue({ ...mockUser, passwordHash: null });
      await expect(
        service.login({ email: mockUser.email, password: 'any' }),
      ).rejects.toThrow(UnauthorizedException);
    });
  });

  describe('loginWithGoogle', () => {
    it('creates a new user if googleId not found', async () => {
      mockUsersService.findByGoogleId.mockResolvedValue(null);
      mockUsersService.create.mockResolvedValue(mockUser);
      const result = await service.loginWithGoogle({
        googleId: 'g-123',
        email: 'g@gmail.com',
        displayName: 'Google User',
        avatarUrl: 'https://avatar.url',
      });
      expect(mockUsersService.create).toHaveBeenCalled();
      expect(result).toHaveProperty('accessToken');
    });

    it('returns tokens for existing Google user without creating', async () => {
      mockUsersService.findByGoogleId.mockResolvedValue(mockUser);
      const result = await service.loginWithGoogle({
        googleId: 'g-existing',
        email: mockUser.email,
        displayName: 'Google User',
        avatarUrl: '',
      });
      expect(mockUsersService.create).not.toHaveBeenCalled();
      expect(result.user).toEqual(mockUser);
    });
  });

  describe('loginWithGoogleIdToken', () => {
    it('verifies the id token, finds-or-creates the user and issues tokens', async () => {
      mockedAxios.get.mockResolvedValue({
        data: {
          aud: 'client-id',
          sub: 'g-sub-1',
          email: 'mobile@gmail.com',
          name: 'Mobile User',
          picture: 'https://pic',
        },
      } as any);
      mockUsersService.findByGoogleId.mockResolvedValue(null);
      mockUsersService.create.mockResolvedValue(mockUser);

      const result = await service.loginWithGoogleIdToken('valid-id-token');
      expect(mockedAxios.get).toHaveBeenCalledWith(
        'https://oauth2.googleapis.com/tokeninfo',
        { params: { id_token: 'valid-id-token' } },
      );
      expect(mockUsersService.create).toHaveBeenCalled();
      expect(result).toHaveProperty('accessToken');
    });

    it('throws UnauthorizedException when Google rejects the token', async () => {
      mockedAxios.get.mockRejectedValue(new Error('400'));
      await expect(
        service.loginWithGoogleIdToken('bad-token'),
      ).rejects.toThrow(UnauthorizedException);
    });

    it('throws UnauthorizedException when the token payload lacks sub/email', async () => {
      mockedAxios.get.mockResolvedValue({ data: { aud: 'x' } } as any);
      await expect(
        service.loginWithGoogleIdToken('incomplete'),
      ).rejects.toThrow(UnauthorizedException);
    });

    it('rejects a token whose audience is not in the allow-list', async () => {
      mockConfigService.get.mockImplementation((key: string, def?: string) => {
        if (key === 'GOOGLE_CLIENT_ID') return 'expected-client-id';
        if (key === 'GOOGLE_ALLOWED_AUDIENCES') return '';
        return def ?? 'test-secret';
      });
      mockedAxios.get.mockResolvedValue({
        data: { aud: 'attacker-client-id', sub: 's', email: 'e@x.com' },
      } as any);
      await expect(
        service.loginWithGoogleIdToken('wrong-aud'),
      ).rejects.toThrow(UnauthorizedException);
    });
  });

  describe('refresh', () => {
    it('issues new tokens for a valid userId', async () => {
      mockUsersService.findById.mockResolvedValue(mockUser);
      const result = await service.refresh(mockUser.id);
      expect(mockUsersService.findById).toHaveBeenCalledWith(mockUser.id);
      expect(result).toHaveProperty('accessToken');
    });
  });
});
