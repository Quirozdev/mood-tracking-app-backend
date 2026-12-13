import { API_PREFIX } from '@/bootstrap/constants';

export const API_ROUTES = {
  users: `${API_PREFIX}/users`,
  authLogin: `${API_PREFIX}/auth/login`,
  authMe: `${API_PREFIX}/auth/me`,
  authRefreshTokens: `${API_PREFIX}/auth/refresh-tokens`,
  authLogout: `${API_PREFIX}/auth/logout`,
  moods: `${API_PREFIX}/moods`,
  healthLive: `${API_PREFIX}/health/live`,
  healthReady: `${API_PREFIX}/health/ready`,
} as const;
