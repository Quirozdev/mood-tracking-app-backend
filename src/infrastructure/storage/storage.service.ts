import {
  GetObjectCommand,
  PutObjectCommand,
  PutObjectCommandInput,
  S3Client,
} from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { Inject, Injectable, OnModuleDestroy } from '@nestjs/common';
import storageConfig from '@/infrastructure/storage/storage.config';
import type { ConfigType } from '@nestjs/config';
import { S3_CLIENT } from '@/infrastructure/storage/storage.const';

@Injectable()
export class StorageService implements OnModuleDestroy {
  constructor(
    @Inject(S3_CLIENT)
    private readonly s3: S3Client,

    @Inject(storageConfig.KEY)
    private readonly config: ConfigType<typeof storageConfig>,
  ) {}

  async upload(
    buffer: Buffer<ArrayBufferLike>,
    key: string,
    contentType: string,
  ) {
    const params: PutObjectCommandInput = {
      Bucket: this.config.bucket,
      Key: key,
      Body: buffer,
      ContentType: contentType,
    };

    await this.s3.send(new PutObjectCommand(params));

    return key;
  }

  async getPresignedDownloadUrl(key: string) {
    const command = new GetObjectCommand({
      Bucket: this.config.bucket,
      Key: key,
    });

    return getSignedUrl(this.s3, command, {
      expiresIn: this.config.presignedUrlExpiresIn,
    });
  }

  onModuleDestroy() {
    this.s3.destroy();
  }
}
