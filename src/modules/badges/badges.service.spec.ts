import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { BadgesService } from './badges.service';
import { Badge } from './entities/badge.entity';
import { UserBadge } from './entities/user-badge.entity';

const mockBadge = { id: 'badge-1', slug: 'newcomer', name: 'Newcomer', tier: 'newcomer' };
const mockUserBadge = { id: 'ub-1', userId: 'user-1', badgeId: 'badge-1' };

const mockBadgeRepo = {
  find: jest.fn(),
  findOne: jest.fn(),
  create: jest.fn(),
  save: jest.fn(),
};
const mockUserBadgeRepo = {
  find: jest.fn(),
  findOne: jest.fn(),
  create: jest.fn(),
  save: jest.fn(),
};

describe('BadgesService', () => {
  let service: BadgesService;

  beforeEach(async () => {
    jest.clearAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        BadgesService,
        { provide: getRepositoryToken(Badge), useValue: mockBadgeRepo },
        { provide: getRepositoryToken(UserBadge), useValue: mockUserBadgeRepo },
      ],
    }).compile();
    service = module.get<BadgesService>(BadgesService);
  });

  describe('awardBadge', () => {
    it('awards badge when user does not already have it', async () => {
      mockBadgeRepo.findOne.mockResolvedValue(mockBadge);
      mockUserBadgeRepo.findOne.mockResolvedValue(null);
      mockUserBadgeRepo.create.mockReturnValue(mockUserBadge);
      mockUserBadgeRepo.save.mockResolvedValue(mockUserBadge);
      const result = await service.awardBadge('user-1', 'newcomer');
      expect(mockUserBadgeRepo.save).toHaveBeenCalled();
      expect(result).toEqual(mockUserBadge);
    });

    it('returns null when user already has the badge', async () => {
      mockBadgeRepo.findOne.mockResolvedValue(mockBadge);
      mockUserBadgeRepo.findOne.mockResolvedValue(mockUserBadge);
      const result = await service.awardBadge('user-1', 'newcomer');
      expect(mockUserBadgeRepo.save).not.toHaveBeenCalled();
      expect(result).toBeNull();
    });

    it('returns null when badge slug does not exist', async () => {
      mockBadgeRepo.findOne.mockResolvedValue(null);
      const result = await service.awardBadge('user-1', 'nonexistent');
      expect(result).toBeNull();
    });
  });

  describe('hasBadge', () => {
    it('returns true when user has the badge', async () => {
      mockBadgeRepo.findOne.mockResolvedValue(mockBadge);
      mockUserBadgeRepo.findOne.mockResolvedValue(mockUserBadge);
      expect(await service.hasBadge('user-1', 'newcomer')).toBe(true);
    });

    it('returns false when user does not have the badge', async () => {
      mockBadgeRepo.findOne.mockResolvedValue(mockBadge);
      mockUserBadgeRepo.findOne.mockResolvedValue(null);
      expect(await service.hasBadge('user-1', 'newcomer')).toBe(false);
    });
  });

  describe('getAllBadges', () => {
    it('returns all badge definitions', async () => {
      mockBadgeRepo.find.mockResolvedValue([mockBadge]);
      const result = await service.getAllBadges();
      expect(result).toEqual([mockBadge]);
    });
  });
});
