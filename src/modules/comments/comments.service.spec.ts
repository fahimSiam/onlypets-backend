import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { NotFoundException, ForbiddenException } from '@nestjs/common';
import { CommentsService } from './comments.service';
import { Comment } from './entities/comment.entity';
import { PostsService } from '../posts/posts.service';

const mockComment: Partial<Comment> = {
  id: 'comment-1',
  postId: 'post-1',
  userId: 'user-1',
  content: 'Good boy!',
  likeCount: 0,
};

const mockCommentRepo = {
  create: jest.fn(),
  save: jest.fn(),
  findOne: jest.fn(),
  findAndCount: jest.fn(),
  remove: jest.fn(),
};

const mockPostsService = {
  incrementCommentCount: jest.fn(),
};

describe('CommentsService', () => {
  let service: CommentsService;

  beforeEach(async () => {
    jest.clearAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        CommentsService,
        { provide: getRepositoryToken(Comment), useValue: mockCommentRepo },
        { provide: PostsService, useValue: mockPostsService },
      ],
    }).compile();
    service = module.get<CommentsService>(CommentsService);
  });

  describe('create', () => {
    it('saves the comment and bumps the post comment count', async () => {
      mockCommentRepo.create.mockReturnValue(mockComment);
      mockCommentRepo.save.mockResolvedValue(mockComment);
      const result = await service.create('post-1', 'user-1', 'Good boy!');
      expect(result).toEqual(mockComment);
      expect(mockPostsService.incrementCommentCount).toHaveBeenCalledWith('post-1');
    });
  });

  describe('findByPost', () => {
    it('returns paginated comments', async () => {
      mockCommentRepo.findAndCount.mockResolvedValue([[mockComment], 1]);
      const result = await service.findByPost('post-1', 1, 20);
      expect(result).toEqual({ data: [mockComment], total: 1, page: 1, limit: 20 });
    });
  });

  describe('delete', () => {
    it('removes a comment owned by the caller', async () => {
      mockCommentRepo.findOne.mockResolvedValue({ ...mockComment });
      await service.delete('comment-1', 'user-1');
      expect(mockCommentRepo.remove).toHaveBeenCalled();
    });

    it('throws NotFoundException when missing', async () => {
      mockCommentRepo.findOne.mockResolvedValue(null);
      await expect(service.delete('bad', 'user-1')).rejects.toThrow(NotFoundException);
    });

    it('throws ForbiddenException for a non-owner', async () => {
      mockCommentRepo.findOne.mockResolvedValue({ ...mockComment });
      await expect(service.delete('comment-1', 'other')).rejects.toThrow(ForbiddenException);
    });
  });

  describe('like', () => {
    it('increments likeCount', async () => {
      const c = { ...mockComment, likeCount: 0 };
      mockCommentRepo.findOne.mockResolvedValue(c);
      mockCommentRepo.save.mockImplementation((x) => Promise.resolve(x));
      const result = await service.like('comment-1');
      expect(result.likeCount).toBe(1);
    });

    it('throws NotFoundException when missing', async () => {
      mockCommentRepo.findOne.mockResolvedValue(null);
      await expect(service.like('bad')).rejects.toThrow(NotFoundException);
    });
  });
});
