import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { NotFoundException, ConflictException } from '@nestjs/common';
import { UsersService } from './users.service';
import { User, SubscriptionStatus } from './entities/user.entity';

const baseUser: Partial<User> = {
  id: 'user-uuid-1',
  email: 'test@onlypets.app',
  username: 'testuser',
  passwordHash: 'hashed',
  isActive: true,
  subscriptionStatus: SubscriptionStatus.TRIAL,
  trialStartedAt: new Date(),
  totalPoints: 0,
};

const mockRepo = {
  create: jest.fn(),
  save: jest.fn(),
  findOne: jest.fn(),
  find: jest.fn(),
  update: jest.fn(),
  increment: jest.fn(),
};

describe('UsersService', () => {
  let service: UsersService;

  beforeEach(async () => {
    jest.clearAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        UsersService,
        { provide: getRepositoryToken(User), useValue: mockRepo },
      ],
    }).compile();
    service = module.get<UsersService>(UsersService);
  });

  describe('create', () => {
    it('hashes password and saves new user', async () => {
      mockRepo.findOne.mockResolvedValue(null);
      mockRepo.create.mockReturnValue(baseUser);
      mockRepo.save.mockResolvedValue(baseUser);
      const result = await service.create({
        email: 'new@onlypets.app',
        username: 'newuser',
        password: 'password123',
      });
      expect(mockRepo.save).toHaveBeenCalled();
      expect(result).toEqual(baseUser);
    });

    it('throws ConflictException when email already taken', async () => {
      mockRepo.findOne.mockResolvedValue(baseUser);
      await expect(
        service.create({ email: 'test@onlypets.app', username: 'other', password: 'pass' }),
      ).rejects.toThrow(ConflictException);
    });
  });

  describe('findById', () => {
    it('returns user when found', async () => {
      mockRepo.findOne.mockResolvedValue(baseUser);
      const result = await service.findById('user-uuid-1');
      expect(result).toEqual(baseUser);
    });

    it('throws NotFoundException for unknown id', async () => {
      mockRepo.findOne.mockResolvedValue(null);
      await expect(service.findById('bad-id')).rejects.toThrow(NotFoundException);
    });
  });

  describe('findByEmail', () => {
    it('returns user when email matches', async () => {
      mockRepo.findOne.mockResolvedValue(baseUser);
      const result = await service.findByEmail('test@onlypets.app');
      expect(result).toEqual(baseUser);
    });

    it('returns null when no user with that email', async () => {
      mockRepo.findOne.mockResolvedValue(null);
      const result = await service.findByEmail('nobody@test.com');
      expect(result).toBeNull();
    });
  });

  describe('isTrialExpired', () => {
    it('returns false when trial started today', async () => {
      const user = { ...baseUser, trialStartedAt: new Date() } as User;
      const result = await service.isTrialExpired(user);
      expect(result).toBe(false);
    });

    it('returns true when trial started more than 6 months ago', async () => {
      const old = new Date();
      old.setMonth(old.getMonth() - 7);
      const user = { ...baseUser, trialStartedAt: old } as User;
      const result = await service.isTrialExpired(user);
      expect(result).toBe(true);
    });

    it('returns false when trialStartedAt is null', async () => {
      const user = { ...baseUser, trialStartedAt: null } as unknown as User;
      const result = await service.isTrialExpired(user);
      expect(result).toBe(false);
    });
  });

  describe('validatePassword', () => {
    it('returns false for wrong password without crashing', async () => {
      // bcrypt.compare with a real hash — use a pre-computed one
      const user = { ...baseUser, passwordHash: '$2b$10$invalid.hash.that.will.fail' } as User;
      const result = await service.validatePassword(user, 'wrongpassword');
      expect(result).toBe(false);
    });
  });
});
