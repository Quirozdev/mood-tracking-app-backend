import { registerAs } from '@nestjs/config';
import type { AuthConfig } from '@/auth/types/auth-config.type';
import { API_PREFIX } from '@/bootstrap/constants';

export default registerAs('auth', (): AuthConfig => ({
  refreshTokenCookie: {
    name: 'refreshToken',
    options: {
      httpOnly: true,
      secure: true,
      sameSite: 'none',
      path: `${API_PREFIX}/auth`,
    },
  },
}));
