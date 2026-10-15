import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { ShortsService } from './shorts.service';
import { Short } from './entities/short.entity';

const mockShortRepo = {
  create: jest.fn(),
  save: jest.fn(),
  find: jest.fn(),
  increment: jest.fn(),
};

describe('ShortsService', () => {
  let service: ShortsService;

  beforeEach(async () => {
    jest.clearAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ShortsService,
        { provide: getRepositoryToken(Short), useValue: mockShortRepo },
      ],
    }).compile();
    service = module.get<ShortsService>(ShortsService);
  });

  describe('create', () => {
    it('creates a short for the user', async () => {
      mockShortRepo.create.mockReturnValue({ id: 'short-1' });
      mockShortRepo.save.mockResolvedValue({ id: 'short-1' });
      const result = await service.create('user-1', { cloudflareVideoId: 'v1' });
      expect(mockShortRepo.create).toHaveBeenCalledWith({ cloudflareVideoId: 'v1', userId: 'user-1' });
      expect(result).toEqual({ id: 'short-1' });
    });
  });

  describe('getFeed', () => {
    it('returns non-deleted shorts newest first with pagination', async () => {
      mockShortRepo.find.mockResolvedValue([{ id: 'short-1' }]);
      const result = await service.getFeed(2, 10);
      expect(result).toEqual([{ id: 'short-1' }]);
      expect(mockShortRepo.find).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { isDeleted: false },
          take: 10,
          skip: 10,
        }),
      );
    });
  });

  describe('like', () => {
    it('increments likeCount', async () => {
      await service.like('short-1');
      expect(mockShortRepo.increment).toHaveBeenCalledWith({ id: 'short-1' }, 'likeCount', 1);
    });
  });

  describe('view', () => {
    it('increments viewCount', async () => {
      await service.view('short-1');
      expect(mockShortRepo.increment).toHaveBeenCalledWith({ id: 'short-1' }, 'viewCount', 1);
    });
  });
});
