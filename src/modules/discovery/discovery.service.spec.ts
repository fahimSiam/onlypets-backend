import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { DiscoveryService } from './discovery.service';
import { SwipeProfile, SwipeAction } from './entities/swipe-profile.entity';
import { Pet } from '../pets/entities/pet.entity';
import { UsersService } from '../users/users.service';

const mockSwipeRepo = {
  find: jest.fn(),
  findOne: jest.fn(),
  save: jest.fn(),
  create: jest.fn(),
  manager: { getRepository: jest.fn() },
};

const mockPetRepo = {
  createQueryBuilder: jest.fn(),
};

describe('DiscoveryService', () => {
  let service: DiscoveryService;

  beforeEach(async () => {
    jest.clearAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        DiscoveryService,
        { provide: getRepositoryToken(SwipeProfile), useValue: mockSwipeRepo },
        { provide: getRepositoryToken(Pet), useValue: mockPetRepo },
        { provide: UsersService, useValue: {} },
      ],
    }).compile();
    service = module.get<DiscoveryService>(DiscoveryService);
  });

  describe('swipe', () => {
    it('records a new swipe and reports a match on mutual like', async () => {
      mockSwipeRepo.findOne
        .mockResolvedValueOnce(null) // no existing swipe
        .mockResolvedValueOnce({ id: 'mutual' }); // target already liked back
      mockSwipeRepo.create.mockReturnValue({});
      mockSwipeRepo.save.mockResolvedValue({});

      const result = await service.swipe('me', 'them', SwipeAction.LIKE);
      expect(mockSwipeRepo.save).toHaveBeenCalled();
      expect(result).toEqual({ matched: true });
    });

    it('reports no match on a like without reciprocation', async () => {
      mockSwipeRepo.findOne
        .mockResolvedValueOnce(null)
        .mockResolvedValueOnce(null);
      mockSwipeRepo.create.mockReturnValue({});
      mockSwipeRepo.save.mockResolvedValue({});

      const result = await service.swipe('me', 'them', SwipeAction.LIKE);
      expect(result).toEqual({ matched: false });
    });

    it('does not re-save an existing swipe', async () => {
      mockSwipeRepo.findOne.mockResolvedValueOnce({ id: 'existing' });
      const result = await service.swipe('me', 'them', SwipeAction.PASS);
      expect(mockSwipeRepo.save).not.toHaveBeenCalled();
      expect(result).toEqual({ matched: false });
    });
  });

  describe('getMatches', () => {
    it('returns [] when the user has liked nobody', async () => {
      mockSwipeRepo.find.mockResolvedValueOnce([]); // iLiked
      const result = await service.getMatches('me');
      expect(result).toEqual([]);
    });

    it('returns the intersection of mutual likes', async () => {
      mockSwipeRepo.find
        .mockResolvedValueOnce([{ targetId: 'a' }, { targetId: 'b' }]) // iLiked
        .mockResolvedValueOnce([{ swiperId: 'b' }, { swiperId: 'c' }]); // theyLikedMe
      const findByIds = jest.fn().mockResolvedValue([{ id: 'b' }]);
      mockSwipeRepo.manager.getRepository.mockReturnValue({ findByIds });

      const result = await service.getMatches('me');
      expect(findByIds).toHaveBeenCalledWith(['b']);
      expect(result).toEqual([{ id: 'b' }]);
    });
  });
});
