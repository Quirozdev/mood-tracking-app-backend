import { registerAs } from '@nestjs/config';

export default registerAs('storage', () => {
  return {
    region: process.env.AWS_REGION!,

    bucket: process.env.AWS_S3_BUCKET!,

    endpoint: process.env.AWS_ENDPOINT_URL,

    forcePathStyle: process.env.AWS_S3_FORCE_PATH_STYLE === 'true',

    presignedUrlExpiresIn: Number(process.env.AWS_S3_PRESIGNED_URL_EXPIRES_IN!),

    accessKeyId: process.env.AWS_ACCESS_KEY_ID!,

    secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY!,
  };
});
