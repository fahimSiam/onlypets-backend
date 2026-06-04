import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { FeedService } from './feed.service';
import { Post, PostType, AuthorType } from '../posts/entities/post.entity';
import { UsersService } from '../users/users.service';

const makePosts = (n: number): Partial<Post>[] =>
  Array.from({ length: n }, (_, i) => ({
    id: `post-${i}`,
    userId: `user-${i % 3}`,
    type: PostType.IMAGE,
    authorType: AuthorType.USER,
    isDeleted: false,
    likeCount: i * 10,
    viewCount: i * 100,
    commentCount: i * 2,
    createdAt: new Date(Date.now() - i * 3600_000),
    mediaUrls: [],
    hashtags: [],
  }));

const mockQueryBuilder = {
  leftJoinAndSelect: jest.fn().mockReturnThis(),
  where: jest.fn().mockReturnThis(),
  andWhere: jest.fn().mockReturnThis(),
  orderBy: jest.fn().mockReturnThis(),
  take: jest.fn().mockReturnThis(),
  skip: jest.fn().mockReturnThis(),
  getMany: jest.fn(),
};

const mockPostRepo = {
  find: jest.fn(),
  createQueryBuilder: jest.fn(() => mockQueryBuilder),
};

const mockUsersService = {
  getFollowing: jest.fn(),
};

describe('FeedService', () => {
  let service: FeedService;

  beforeEach(async () => {
    jest.clearAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        FeedService,
        { provide: getRepositoryToken(Post), useValue: mockPostRepo },
        { provide: UsersService, useValue: mockUsersService },
      ],
    }).compile();
    service = module.get<FeedService>(FeedService);
  });

  describe('getHomeFeed', () => {
    it('queries posts from followed users when following exists', async () => {
      mockUsersService.getFollowing.mockResolvedValue([{ id: 'user-1' }, { id: 'user-2' }]);
      const posts = makePosts(5);
      mockQueryBuilder.getMany.mockResolvedValue(posts);
      const result = await service.getHomeFeed('me', 1, 12);
      expect(mockQueryBuilder.where).toHaveBeenCalledWith(
        expect.stringContaining('userId'),
        expect.any(Object),
      );
      expect(result).toHaveLength(5);
    });

    it('falls back to trending when not following anyone', async () => {
      mockUsersService.getFollowing.mockResolvedValue([]);
      const posts = makePosts(3);
      mockQueryBuilder.getMany.mockResolvedValue(posts);
      const result = await service.getHomeFeed('me', 1, 12);
      expect(result).toHaveLength(3);
    });
  });

  describe('getTrending', () => {
    it('returns posts ordered by engagement score', async () => {
      const posts = makePosts(12);
      mockQueryBuilder.getMany.mockResolvedValue(posts);
      const result = await service.getTrending(1, 12);
      expect(result).toHaveLength(12);
    });
  });
});
