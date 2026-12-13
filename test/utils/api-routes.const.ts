import { API_PREFIX } from '@/bootstrap/constants';

export const API_ROUTES = {
  users: `${API_PREFIX}/users`,
  authLogin: `${API_PREFIX}/auth/login`,
  authMe: `${API_PREFIX}/auth/me`,
} as const;
