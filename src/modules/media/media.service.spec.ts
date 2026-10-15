import { Test, TestingModule } from '@nestjs/testing';
import { ConfigService } from '@nestjs/config';
import axios from 'axios';
import { MediaService } from './media.service';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';

jest.mock('@aws-sdk/s3-request-presigner');
jest.mock('axios');

const mockedGetSignedUrl = getSignedUrl as jest.MockedFunction<typeof getSignedUrl>;
const mockedAxios = axios as jest.Mocked<typeof axios>;

const config: Record<string, string> = {
  CLOUDFLARE_R2_BUCKET: 'onlypets-media',
  CLOUDFLARE_R2_PUBLIC_URL: 'https://media.onlypets.app',
  CLOUDFLARE_ACCOUNT_ID: 'acct123',
  CLOUDFLARE_STREAM_API_TOKEN: 'stream-token',
  CLOUDFLARE_R2_ACCESS_KEY_ID: 'akid',
  CLOUDFLARE_R2_SECRET_ACCESS_KEY: 'secret',
};

describe('MediaService', () => {
  let service: MediaService;

  beforeEach(async () => {
    jest.clearAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        MediaService,
        {
          provide: ConfigService,
          useValue: { get: (k: string, d?: string) => config[k] ?? d ?? '' },
        },
      ],
    }).compile();
    service = module.get<MediaService>(MediaService);
  });

  describe('getImageUploadUrl', () => {
    it('returns a signed upload url and a public url under the folder/user path', async () => {
      mockedGetSignedUrl.mockResolvedValue('https://signed.example/upload');
      const result = await service.getImageUploadUrl('user-1', 'image/png', 'posts');
      expect(result.uploadUrl).toBe('https://signed.example/upload');
      expect(result.key).toMatch(/^posts\/user-1\/.*\.png$/);
      expect(result.publicUrl).toBe(`https://media.onlypets.app/${result.key}`);
    });
  });

  describe('initVideoUpload', () => {
    it('requests a direct upload url from Cloudflare Stream', async () => {
      mockedAxios.post.mockResolvedValue({
        data: { result: { uploadURL: 'https://cf/upload', uid: 'vid-1' } },
      } as any);
      const result = await service.initVideoUpload('user-1');
      expect(result).toEqual({ uploadUrl: 'https://cf/upload', videoId: 'vid-1' });
      expect(mockedAxios.post).toHaveBeenCalledWith(
        expect.stringContaining('/accounts/acct123/stream/direct_upload'),
        expect.objectContaining({ creator: 'user-1' }),
        expect.objectContaining({
          headers: { Authorization: 'Bearer stream-token' },
        }),
      );
    });
  });

  describe('stream url helpers', () => {
    it('builds an HLS manifest url', () => {
      expect(service.getVideoStreamUrl('vid-1')).toBe(
        'https://customer-acct123.cloudflarestream.com/vid-1/manifest/video.m3u8',
      );
    });

    it('builds a thumbnail url', () => {
      expect(service.getVideoThumbnailUrl('vid-1')).toBe(
        'https://customer-acct123.cloudflarestream.com/vid-1/thumbnails/thumbnail.jpg',
      );
    });
  });
});
