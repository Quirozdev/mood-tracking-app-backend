import type { CookieOptions } from 'express';

export type AuthConfig = {
  refreshTokenCookie: { name: string; options: CookieOptions };
};
