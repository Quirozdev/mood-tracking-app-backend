import { registerAs } from '@nestjs/config';
import type { AuthConfig } from './types/auth-config.type';

export default registerAs('auth', (): AuthConfig => ({
  refreshTokenCookie: {
    name: 'refreshToken',
    options: {
      httpOnly: true,
      secure: true,
      sameSite: 'none',
      path: '/auth',
    },
  },
}));
