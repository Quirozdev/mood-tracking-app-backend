import {
  GetObjectCommand,
  PutObjectCommand,
  PutObjectCommandInput,
  S3,
} from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { Inject, Injectable, OnModuleDestroy } from '@nestjs/common';
import storageConfig from './storage.config';
import type { ConfigType } from '@nestjs/config';

@Injectable()
export class StorageService implements OnModuleDestroy {
  private readonly s3: S3;

  constructor(
    @Inject(storageConfig.KEY)
    private readonly config: ConfigType<typeof storageConfig>,
  ) {
    this.s3 = new S3({
      region: this.config.region,
      endpoint: this.config.endpoint,
      forcePathStyle: this.config.forcePathStyle,
      credentials: {
        accessKeyId: this.config.accessKeyId,
        secretAccessKey: this.config.secretAccessKey,
      },
    });
  }

  async upload(buffer: Buffer<ArrayBufferLike>, key: string) {
    const params: PutObjectCommandInput = {
      Bucket: this.config.bucket,
      Key: key,
      Body: buffer,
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
