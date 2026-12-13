const {
  S3Client,
  CreateBucketCommand,
  HeadBucketCommand,
} = require('@aws-sdk/client-s3');

const s3 = new S3Client({
  region: process.env.AWS_REGION,
  endpoint: process.env.AWS_ENDPOINT_URL,
  forcePathStyle: process.env.AWS_S3_FORCE_PATH_STYLE === 'true',
  credentials: {
    accessKeyId: process.env.AWS_ACCESS_KEY_ID,
    secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
  },
});

async function createTestBucket() {
  const bucket = process.env.AWS_S3_BUCKET;

  if (!bucket) {
    throw new Error('AWS_S3_BUCKET is not configured');
  }

  try {
    await s3.send(new HeadBucketCommand({ Bucket: bucket }));

    console.log(`S3 bucket "${bucket}" already exists.`);
    return;
  } catch (error) {
    if (error.$metadata?.httpStatusCode !== 404) {
      throw error;
    }
  }

  await s3.send(new CreateBucketCommand({ Bucket: bucket }));

  console.log(`S3 bucket "${bucket}" created successfully.`);
}

createTestBucket()
  .catch((error) => {
    console.error('Failed to initialize test S3 bucket:', error);
    process.exitCode = 1;
  })
  .finally(() => {
    s3.destroy();
  });
