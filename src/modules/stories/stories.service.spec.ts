import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { StoriesService } from './stories.service';
import { Story } from './entities/story.entity';

const mockQueryBuilder = {
  leftJoinAndSelect: jest.fn().mockReturnThis(),
  where: jest.fn().mockReturnThis(),
  andWhere: jest.fn().mockReturnThis(),
  orderBy: jest.fn().mockReturnThis(),
  getMany: jest.fn(),
};

const mockStoryRepo = {
  create: jest.fn(),
  save: jest.fn(),
  increment: jest.fn(),
  delete: jest.fn(),
  createQueryBuilder: jest.fn(() => mockQueryBuilder),
};

describe('StoriesService', () => {
  let service: StoriesService;

  beforeEach(async () => {
    jest.clearAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        StoriesService,
        { provide: getRepositoryToken(Story), useValue: mockStoryRepo },
      ],
    }).compile();
    service = module.get<StoriesService>(StoriesService);
  });

  describe('create', () => {
    it('sets a 24h expiry and saves', async () => {
      mockStoryRepo.create.mockImplementation((x) => x);
      mockStoryRepo.save.mockImplementation((x) => Promise.resolve(x));
      const before = Date.now();
      const result = await service.create('user-1', { mediaUrl: 'x' });
      const expiresAt = (result as Story).expiresAt.getTime();
      // ~24h in the future
      expect(expiresAt).toBeGreaterThan(before + 23 * 3600_000);
      expect(expiresAt).toBeLessThan(before + 25 * 3600_000);
    });
  });

  describe('getFeedStories', () => {
    it('returns [] when no following ids (avoids empty IN crash)', async () => {
      const result = await service.getFeedStories([]);
      expect(result).toEqual([]);
      expect(mockStoryRepo.createQueryBuilder).not.toHaveBeenCalled();
    });

    it('queries for stories from followed users', async () => {
      mockQueryBuilder.getMany.mockResolvedValue([{ id: 's1' }]);
      const result = await service.getFeedStories(['user-2']);
      expect(result).toEqual([{ id: 's1' }]);
      expect(mockQueryBuilder.where).toHaveBeenCalled();
    });
  });

  describe('recordView', () => {
    it('increments viewCount', async () => {
      await service.recordView('s1');
      expect(mockStoryRepo.increment).toHaveBeenCalledWith({ id: 's1' }, 'viewCount', 1);
    });
  });

  describe('expireOldStories', () => {
    it('deletes stories whose expiry is in the past', async () => {
      await service.expireOldStories();
      expect(mockStoryRepo.delete).toHaveBeenCalledTimes(1);
      const arg = mockStoryRepo.delete.mock.calls[0][0];
      // LessThan(now) — the TypeORM operator type encodes '<'
      expect(arg.expiresAt._type).toBe('lessThan');
    });
  });
});
