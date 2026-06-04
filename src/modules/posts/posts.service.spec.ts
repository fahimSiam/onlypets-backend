import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { NotFoundException, ForbiddenException, ConflictException } from '@nestjs/common';
import { PostsService } from './posts.service';
import { Post, PostType, AuthorType } from './entities/post.entity';
import { PostLike } from './entities/post-like.entity';

const mockPost: Partial<Post> = {
  id: 'post-uuid-1',
  userId: 'user-uuid-1',
  type: PostType.IMAGE,
  authorType: AuthorType.USER,
  mediaUrls: ['https://example.com/image.jpg'],
  caption: 'Test post',
  hashtags: ['pets'],
  likeCount: 5,
  commentCount: 2,
  viewCount: 100,
  isDeleted: false,
  createdAt: new Date(),
};

const mockPostRepo = {
  create: jest.fn(),
  save: jest.fn(),
  findOne: jest.fn(),
  find: jest.fn(),
  update: jest.fn(),
  increment: jest.fn(),
  decrement: jest.fn(),
};

const mockLikeRepo = {
  create: jest.fn(),
  save: jest.fn(),
  findOne: jest.fn(),
  remove: jest.fn(),
};

describe('PostsService', () => {
  let service: PostsService;

  beforeEach(async () => {
    jest.clearAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        PostsService,
        { provide: getRepositoryToken(Post), useValue: mockPostRepo },
        { provide: getRepositoryToken(PostLike), useValue: mockLikeRepo },
      ],
    }).compile();
    service = module.get<PostsService>(PostsService);
  });

  describe('create', () => {
    it('creates and returns a post', async () => {
      mockPostRepo.create.mockReturnValue(mockPost);
      mockPostRepo.save.mockResolvedValue(mockPost);
      const result = await service.create('user-uuid-1', { type: PostType.IMAGE, mediaUrls: ['url'] });
      expect(mockPostRepo.save).toHaveBeenCalled();
      expect(result).toEqual(mockPost);
    });
  });

  describe('findById', () => {
    it('returns the post when found', async () => {
      mockPostRepo.findOne.mockResolvedValue(mockPost);
      const result = await service.findById('post-uuid-1');
      expect(result).toEqual(mockPost);
    });

    it('throws NotFoundException when post does not exist', async () => {
      mockPostRepo.findOne.mockResolvedValue(null);
      await expect(service.findById('bad-id')).rejects.toThrow(NotFoundException);
    });
  });

  describe('softDelete', () => {
    it('marks post as deleted when caller is the owner', async () => {
      mockPostRepo.findOne.mockResolvedValue(mockPost);
      mockPostRepo.update.mockResolvedValue(undefined);
      await service.softDelete('post-uuid-1', 'user-uuid-1');
      expect(mockPostRepo.update).toHaveBeenCalledWith('post-uuid-1', { isDeleted: true });
    });

    it('throws ForbiddenException when caller is not the owner', async () => {
      mockPostRepo.findOne.mockResolvedValue(mockPost);
      await expect(service.softDelete('post-uuid-1', 'other-user')).rejects.toThrow(ForbiddenException);
    });
  });

  describe('like', () => {
    it('saves a like and increments likeCount', async () => {
      mockLikeRepo.findOne.mockResolvedValue(null);
      mockLikeRepo.create.mockReturnValue({ postId: 'post-uuid-1', userId: 'user-uuid-1' });
      mockLikeRepo.save.mockResolvedValue({});
      mockPostRepo.increment.mockResolvedValue(undefined);
      await service.like('post-uuid-1', 'user-uuid-1');
      expect(mockLikeRepo.save).toHaveBeenCalled();
      expect(mockPostRepo.increment).toHaveBeenCalledWith({ id: 'post-uuid-1' }, 'likeCount', 1);
    });

    it('throws ConflictException if post is already liked', async () => {
      mockLikeRepo.findOne.mockResolvedValue({ id: 'like-uuid' });
      await expect(service.like('post-uuid-1', 'user-uuid-1')).rejects.toThrow(ConflictException);
    });
  });

  describe('unlike', () => {
    it('removes like and decrements likeCount', async () => {
      const like = { id: 'like-uuid', postId: 'post-uuid-1', userId: 'user-uuid-1' };
      mockLikeRepo.findOne.mockResolvedValue(like);
      mockLikeRepo.remove.mockResolvedValue(undefined);
      mockPostRepo.decrement.mockResolvedValue(undefined);
      await service.unlike('post-uuid-1', 'user-uuid-1');
      expect(mockLikeRepo.remove).toHaveBeenCalledWith(like);
      expect(mockPostRepo.decrement).toHaveBeenCalledWith({ id: 'post-uuid-1' }, 'likeCount', 1);
    });

    it('throws NotFoundException if like does not exist', async () => {
      mockLikeRepo.findOne.mockResolvedValue(null);
      await expect(service.unlike('post-uuid-1', 'user-uuid-1')).rejects.toThrow(NotFoundException);
    });
  });

  describe('incrementViews', () => {
    it('increments the viewCount', async () => {
      mockPostRepo.increment.mockResolvedValue(undefined);
      await service.incrementViews('post-uuid-1');
      expect(mockPostRepo.increment).toHaveBeenCalledWith({ id: 'post-uuid-1' }, 'viewCount', 1);
    });
  });
});
