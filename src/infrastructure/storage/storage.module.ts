import { Module } from '@nestjs/common';
import { StorageService } from '@/infrastructure/storage/storage.service';
import { ConfigModule, type ConfigType } from '@nestjs/config';
import storageConfig from '@/infrastructure/storage/storage.config';
import { S3_CLIENT } from '@/infrastructure/storage/storage.const';
import { S3Client } from '@aws-sdk/client-s3';

@Module({
  imports: [ConfigModule.forFeature(storageConfig)],
  providers: [
    {
      provide: S3_CLIENT,
      inject: [storageConfig.KEY],
      useFactory: (config: ConfigType<typeof storageConfig>) => {
        return new S3Client({
          region: config.region,
          endpoint: config.endpoint,
          forcePathStyle: config.forcePathStyle,
          credentials: {
            accessKeyId: config.accessKeyId,
            secretAccessKey: config.secretAccessKey,
          },
        });
      },
    },
    StorageService,
  ],
  exports: [StorageService],
})
export class StorageModule {}
