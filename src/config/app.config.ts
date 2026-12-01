import { registerAs } from '@nestjs/config';

export default registerAs('app', () => ({
  nodeEnv: process.env.NODE_ENV!,
  port: Number(process.env.PORT!),
  baseUrl: process.env.BASE_URL!,
  frontendBaseUrl: process.env.FRONTEND_BASE_URL!,
}));
