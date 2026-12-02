import Joi from 'joi';

const jwtExpiresInSchema = Joi.string().pattern(
  /^[1-9]\d*(?:ms|s|m|h|d|w|y)$/i,
);

export const envValidationSchema = Joi.object({
  // Application
  NODE_ENV: Joi.string()
    .valid('development', 'production', 'test', 'provision')
    .default('development'),

  PORT: Joi.number().port().default(3000),

  BASE_URL: Joi.string()
    .uri({ scheme: ['http', 'https'] })
    .required(),

  FRONTEND_BASE_URL: Joi.string()
    .uri({ scheme: ['http', 'https'] })
    .optional(),

  // Authentication
  JWT_ACCESS_TOKEN_SECRET: Joi.string().min(32).required(),

  JWT_REFRESH_TOKEN_SECRET: Joi.string()
    .min(32)
    .invalid(Joi.ref('JWT_ACCESS_TOKEN_SECRET'))
    .required(),

  JWT_ACCESS_TOKEN_EXPIRES_IN: jwtExpiresInSchema.default('30m'),
  JWT_REFRESH_TOKEN_EXPIRES_IN: jwtExpiresInSchema.default('30d'),

  // Database
  DB_HOST: Joi.string().required(),
  DB_PORT: Joi.number().port().required(),
  DB_USER: Joi.string().required(),
  DB_PASSWORD: Joi.string().required(),
  DB_NAME: Joi.string().required(),
  DB_SSL: Joi.boolean().default(false),

  // Storage
  AWS_REGION: Joi.string().default('us-east-1'),

  AWS_ENDPOINT_URL: Joi.string()
    .uri({ scheme: ['http', 'https'] })
    .optional(),

  AWS_S3_BUCKET: Joi.string().required(),

  AWS_S3_FORCE_PATH_STYLE: Joi.boolean().default(false),

  AWS_S3_PRESIGNED_URL_EXPIRES_IN: Joi.number()
    .integer()
    .min(1)
    // 7 days
    .max(60 * 60 * 24 * 7)
    .default(300),

  AWS_ACCESS_KEY_ID: Joi.string().required(),

  AWS_SECRET_ACCESS_KEY: Joi.string().required(),
});
