import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import axios from 'axios';
import { NotificationsService } from './notifications.service';
import { Notification, NotificationType } from './entities/notification.entity';

jest.mock('axios');
const mockedAxios = axios as jest.Mocked<typeof axios>;

const mockNotifRepo = {
  create: jest.fn(),
  save: jest.fn(),
  find: jest.fn(),
  update: jest.fn(),
};

describe('NotificationsService', () => {
  let service: NotificationsService;

  beforeEach(async () => {
    jest.clearAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        NotificationsService,
        { provide: getRepositoryToken(Notification), useValue: mockNotifRepo },
      ],
    }).compile();
    service = module.get<NotificationsService>(NotificationsService);
  });

  describe('create', () => {
    it('persists a notification with payload mapped to data', async () => {
      mockNotifRepo.create.mockImplementation((x) => x);
      mockNotifRepo.save.mockImplementation((x) => Promise.resolve(x));
      const result = await service.create({
        userId: 'user-1',
        type: NotificationType.LIKE,
        title: 'New like',
        body: 'Someone liked your post',
        payload: { postId: 'p1' },
      });
      expect((result as any).data).toEqual({ postId: 'p1' });
    });

    it('defaults data to {} when no payload', async () => {
      mockNotifRepo.create.mockImplementation((x) => x);
      mockNotifRepo.save.mockImplementation((x) => Promise.resolve(x));
      const result = await service.create({
        userId: 'user-1',
        type: NotificationType.FOLLOW,
        title: 't',
        body: 'b',
      });
      expect((result as any).data).toEqual({});
    });
  });

  describe('markRead', () => {
    it('sets isRead true scoped to the user', async () => {
      await service.markRead('n1', 'user-1');
      expect(mockNotifRepo.update).toHaveBeenCalledWith(
        { id: 'n1', userId: 'user-1' },
        { isRead: true },
      );
    });
  });

  describe('sendExpoPush', () => {
    it('skips non-Expo tokens without calling Expo', async () => {
      await service.sendExpoPush('not-a-token', 't', 'b');
      expect(mockedAxios.post).not.toHaveBeenCalled();
    });

    it('posts to the Expo push endpoint for valid tokens', async () => {
      mockedAxios.post.mockResolvedValue({ data: {} } as any);
      await service.sendExpoPush('ExponentPushToken[abc]', 'Title', 'Body', { x: 1 });
      expect(mockedAxios.post).toHaveBeenCalledWith(
        'https://exp.host/--/api/v2/push/send',
        expect.objectContaining({ to: 'ExponentPushToken[abc]', title: 'Title' }),
      );
    });
  });
});
