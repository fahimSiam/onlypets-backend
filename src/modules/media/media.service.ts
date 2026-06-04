import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { S3Client, PutObjectCommand } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { v4 as uuidv4 } from 'uuid';
import axios from 'axios';

@Injectable()
export class MediaService {
  private s3: S3Client;
  private bucket: string;
  private publicUrl: string;
  private cfAccountId: string;
  private cfStreamToken: string;

  constructor(private readonly config: ConfigService) {
    this.bucket = config.get<string>('CLOUDFLARE_R2_BUCKET', '');
    this.publicUrl = config.get<string>('CLOUDFLARE_R2_PUBLIC_URL', '');
    this.cfAccountId = config.get<string>('CLOUDFLARE_ACCOUNT_ID', '');
    this.cfStreamToken = config.get<string>('CLOUDFLARE_STREAM_API_TOKEN', '');

    this.s3 = new S3Client({
      region: 'auto',
      endpoint: `https://${this.cfAccountId}.r2.cloudflarestorage.com`,
      credentials: {
        accessKeyId: config.get<string>('CLOUDFLARE_R2_ACCESS_KEY_ID', ''),
        secretAccessKey: config.get<string>('CLOUDFLARE_R2_SECRET_ACCESS_KEY', ''),
      },
    });
  }

  async getImageUploadUrl(
    userId: string,
    contentType: string,
    folder: 'posts' | 'stories' | 'avatars' | 'pets',
  ): Promise<{ uploadUrl: string; publicUrl: string; key: string }> {
    const ext = contentType.split('/')[1] ?? 'jpg';
    const key = `${folder}/${userId}/${uuidv4()}.${ext}`;

    const command = new PutObjectCommand({
      Bucket: this.bucket,
      Key: key,
      ContentType: contentType,
    });

    const uploadUrl = await getSignedUrl(this.s3, command, { expiresIn: 300 });
    return { uploadUrl, publicUrl: `${this.publicUrl}/${key}`, key };
  }

  async initVideoUpload(
    userId: string,
  ): Promise<{ uploadUrl: string; videoId: string }> {
    const response = await axios.post(
      `https://api.cloudflare.com/client/v4/accounts/${this.cfAccountId}/stream/direct_upload`,
      {
        maxDurationSeconds: 300,
        creator: userId,
        requireSignedURLs: false,
      },
      {
        headers: {
          Authorization: `Bearer ${this.cfStreamToken}`,
        },
      },
    );

    const { uploadURL, uid } = response.data.result;
    return { uploadUrl: uploadURL, videoId: uid };
  }

  getVideoStreamUrl(videoId: string): string {
    return `https://customer-${this.cfAccountId}.cloudflarestream.com/${videoId}/manifest/video.m3u8`;
  }

  getVideoThumbnailUrl(videoId: string): string {
    return `https://customer-${this.cfAccountId}.cloudflarestream.com/${videoId}/thumbnails/thumbnail.jpg`;
  }
}
