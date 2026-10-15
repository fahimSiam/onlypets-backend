import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { NotFoundException, ForbiddenException } from '@nestjs/common';
import { MessagesService } from './messages.service';
import { Conversation } from './entities/conversation.entity';
import { Message, MessageType } from './entities/message.entity';
import { Streak } from './entities/streak.entity';

const mockConvRepo = {
  findOne: jest.fn(),
  update: jest.fn(),
  create: jest.fn(),
  save: jest.fn(),
  createQueryBuilder: jest.fn(),
};

const mockMsgRepo = {
  create: jest.fn(),
  save: jest.fn(),
  find: jest.fn(),
};

const mockStreakRepo = {
  findOne: jest.fn(),
  create: jest.fn(),
  save: jest.fn(),
};

describe('MessagesService', () => {
  let service: MessagesService;

  beforeEach(async () => {
    jest.clearAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        MessagesService,
        { provide: getRepositoryToken(Conversation), useValue: mockConvRepo },
        { provide: getRepositoryToken(Message), useValue: mockMsgRepo },
        { provide: getRepositoryToken(Streak), useValue: mockStreakRepo },
      ],
    }).compile();
    service = module.get<MessagesService>(MessagesService);
  });

  describe('getMessages', () => {
    it('throws NotFoundException when conversation is missing', async () => {
      mockConvRepo.findOne.mockResolvedValue(null);
      await expect(service.getMessages('c1', 'user-1')).rejects.toThrow(NotFoundException);
    });

    it('throws ForbiddenException when caller is not a participant', async () => {
      mockConvRepo.findOne.mockResolvedValue({ id: 'c1', participants: [{ id: 'other' }] });
      await expect(service.getMessages('c1', 'user-1')).rejects.toThrow(ForbiddenException);
    });

    it('returns messages for a participant', async () => {
      mockConvRepo.findOne.mockResolvedValue({ id: 'c1', participants: [{ id: 'user-1' }] });
      mockMsgRepo.find.mockResolvedValue([{ id: 'm1' }]);
      const result = await service.getMessages('c1', 'user-1');
      expect(result).toEqual([{ id: 'm1' }]);
    });
  });

  describe('sendMessage', () => {
    it('saves the message, bumps lastMessageAt and starts a streak', async () => {
      mockMsgRepo.create.mockImplementation((x) => x);
      mockMsgRepo.save.mockImplementation((x) => Promise.resolve({ ...x, id: 'm1' }));
      // updateStreak loads the conversation with 2 participants
      mockConvRepo.findOne.mockResolvedValue({
        id: 'c1',
        participants: [{ id: 'user-1' }, { id: 'user-2' }],
      });
      mockStreakRepo.findOne.mockResolvedValue(null); // no existing streak
      mockStreakRepo.create.mockImplementation((x) => x);
      mockStreakRepo.save.mockImplementation((x) => Promise.resolve(x));

      const result = await service.sendMessage('c1', 'user-1', { content: 'hi' });
      expect(result.id).toBe('m1');
      expect(mockConvRepo.update).toHaveBeenCalledWith('c1', {
        lastMessageAt: expect.any(Date),
      });
      const savedStreak = mockStreakRepo.save.mock.calls[0][0];
      expect(savedStreak.currentStreak).toBe(1);
      expect(savedStreak.userId).toBe('user-1');
      expect(savedStreak.friendId).toBe('user-2');
    });

    it('increments an existing streak when the previous message was 24–48h ago', async () => {
      mockMsgRepo.create.mockImplementation((x) => x);
      mockMsgRepo.save.mockImplementation((x) => Promise.resolve({ ...x, id: 'm2' }));
      mockConvRepo.findOne.mockResolvedValue({
        id: 'c1',
        participants: [{ id: 'user-1' }, { id: 'user-2' }],
      });
      const thirtyHoursAgo = new Date(Date.now() - 30 * 3600_000);
      mockStreakRepo.findOne.mockResolvedValue({
        userId: 'user-1',
        friendId: 'user-2',
        currentStreak: 3,
        longestStreak: 3,
        lastMessageAt: thirtyHoursAgo,
        isActive: true,
      });
      mockStreakRepo.save.mockImplementation((x) => Promise.resolve(x));

      await service.sendMessage('c1', 'user-1', { content: 'hi', type: MessageType.TEXT });
      const savedStreak = mockStreakRepo.save.mock.calls[0][0];
      expect(savedStreak.currentStreak).toBe(4);
      expect(savedStreak.longestStreak).toBe(4);
    });

    it('resets a streak when the gap exceeds 48h', async () => {
      mockMsgRepo.create.mockImplementation((x) => x);
      mockMsgRepo.save.mockImplementation((x) => Promise.resolve({ ...x, id: 'm3' }));
      mockConvRepo.findOne.mockResolvedValue({
        id: 'c1',
        participants: [{ id: 'user-1' }, { id: 'user-2' }],
      });
      const threeDaysAgo = new Date(Date.now() - 72 * 3600_000);
      mockStreakRepo.findOne.mockResolvedValue({
        userId: 'user-1',
        friendId: 'user-2',
        currentStreak: 9,
        longestStreak: 9,
        lastMessageAt: threeDaysAgo,
        isActive: true,
      });
      mockStreakRepo.save.mockImplementation((x) => Promise.resolve(x));

      await service.sendMessage('c1', 'user-1', { content: 'hi' });
      const savedStreak = mockStreakRepo.save.mock.calls[0][0];
      expect(savedStreak.currentStreak).toBe(1);
      expect(savedStreak.longestStreak).toBe(9);
    });
  });

  describe('getStreak', () => {
    it('looks up the streak by user and friend', async () => {
      mockStreakRepo.findOne.mockResolvedValue({ currentStreak: 5 });
      const result = await service.getStreak('user-1', 'user-2');
      expect(result).toEqual({ currentStreak: 5 });
    });
  });
});
