import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { PointsService } from './points.service';
import { PointsLog, PointsEvent, POINTS_MAP } from './entities/points-log.entity';
import { UsersService } from '../users/users.service';

const mockManager = {
  getRepository: jest.fn().mockReturnValue({ increment: jest.fn() }),
};

const mockLogRepo = {
  create: jest.fn(),
  save: jest.fn(),
  find: jest.fn(),
  createQueryBuilder: jest.fn(() => ({
    select: jest.fn().mockReturnThis(),
    where: jest.fn().mockReturnThis(),
    getRawOne: jest.fn().mockResolvedValue({ total: '150' }),
  })),
  manager: mockManager,
};

const mockUsersService = {
  update: jest.fn(),
};

describe('PointsService', () => {
  let service: PointsService;

  beforeEach(async () => {
    jest.clearAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        PointsService,
        { provide: getRepositoryToken(PointsLog), useValue: mockLogRepo },
        { provide: UsersService, useValue: mockUsersService },
      ],
    }).compile();
    service = module.get<PointsService>(PointsService);
  });

  describe('credit', () => {
    it('saves a points log entry for a valid event', async () => {
      mockLogRepo.create.mockReturnValue({ userId: 'u1', event: PointsEvent.POST_CREATED_IMAGE, points: 10 });
      mockLogRepo.save.mockResolvedValue({});
      await service.credit('u1', PointsEvent.POST_CREATED_IMAGE, 'ref-1');
      expect(mockLogRepo.save).toHaveBeenCalled();
    });

    it('uses POINTS_MAP value for the event', async () => {
      mockLogRepo.create.mockImplementation((d: any) => d);
      mockLogRepo.save.mockResolvedValue({});
      await service.credit('u1', PointsEvent.SHORT_CREATED);
      expect(mockLogRepo.create).toHaveBeenCalledWith(
        expect.objectContaining({ points: POINTS_MAP[PointsEvent.SHORT_CREATED] }),
      );
    });

    it('uses overridePoints when provided', async () => {
      mockLogRepo.create.mockImplementation((d: any) => d);
      mockLogRepo.save.mockResolvedValue({});
      await service.credit('u1', PointsEvent.STREAK_BONUS, undefined, 25);
      expect(mockLogRepo.create).toHaveBeenCalledWith(
        expect.objectContaining({ points: 25 }),
      );
    });
  });

  describe('getTotal', () => {
    it('returns summed points from the log', async () => {
      const total = await service.getTotal('u1');
      expect(total).toBe(150);
    });
  });

  describe('getHistory', () => {
    it('returns paginated log entries', async () => {
      const logs = [{ id: 'log-1' }, { id: 'log-2' }];
      mockLogRepo.find.mockResolvedValue(logs);
      const result = await service.getHistory('u1', 1, 20);
      expect(result).toHaveLength(2);
    });
  });
});
