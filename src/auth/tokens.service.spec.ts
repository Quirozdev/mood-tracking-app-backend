import { TokensService } from '@/auth/tokens.service';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { describe, expect, it } from 'vitest';

const jwtConfig = {
  accessTokenSecret: 'test-access-secret',
  accessTokenExpiresIn: '15m',
  refreshTokenSecret: 'test-refresh-token',
  refreshTokenExpiresIn: '30d',
};

const payload = {
  sub: 'user-id',
  email: 'test@email.com',
};

interface TokenClaims {
  sub: string;
  email: string;
  iat: number;
  exp: number;
}

describe('TokensService', () => {
  const jwtService = new JwtService();

  const configService = new ConfigService({ jwt: jwtConfig });

  const tokensService = new TokensService(jwtService, configService);

  describe('generateAccessToken', () => {
    it('should generate a valid access token with the expected payload', async () => {
      const token = await tokensService.generateAccessToken(payload);

      const decoded = await jwtService.verifyAsync<TokenClaims>(token, {
        secret: jwtConfig.accessTokenSecret,
      });

      expect(decoded).toMatchObject(payload);
    });

    it('should respect the configured access token expiration', async () => {
      const token = await tokensService.generateAccessToken(payload);

      const decoded = await jwtService.verifyAsync<TokenClaims>(token, {
        secret: jwtConfig.accessTokenSecret,
      });

      expect(decoded.exp - decoded.iat).toBe(15 * 60);
    });
  });

  describe('generateRefreshToken', () => {
    it('should generate a valid refresh token with the expected payload', async () => {
      const token = await tokensService.generateRefreshToken(payload);

      const decoded = await jwtService.verifyAsync<TokenClaims>(token, {
        secret: jwtConfig.refreshTokenSecret,
      });

      expect(decoded).toMatchObject(payload);
    });

    it('should respect the configured refresh token expiration', async () => {
      const token = await tokensService.generateRefreshToken(payload);

      const decoded = await jwtService.verifyAsync<TokenClaims>(token, {
        secret: jwtConfig.refreshTokenSecret,
      });

      expect(decoded.exp - decoded.iat).toBe(30 * 24 * 60 * 60);
    });
  });

  describe('verifyRefreshToken', () => {
    it('should return the payload when the refresh token is valid', async () => {
      const token = await tokensService.generateRefreshToken(payload);

      await expect(
        tokensService.verifyRefreshToken<TokenClaims>(token),
      ).resolves.toMatchObject(payload);
    });

    it('should reject access tokens', async () => {
      const accessToken = await tokensService.generateAccessToken(payload);

      await expect(
        tokensService.verifyRefreshToken<TokenClaims>(accessToken),
      ).resolves.toBeUndefined();
    });

    it('should return undefined for an invalid token', async () => {
      await expect(
        tokensService.verifyRefreshToken<TokenClaims>('invalid-token'),
      ).resolves.toBeUndefined();
    });

    it('should return undefined for an expired token', async () => {
      const expiredToken = await jwtService.signAsync(payload, {
        secret: jwtConfig.refreshTokenSecret,
        expiresIn: -1,
      });

      await expect(
        tokensService.verifyRefreshToken<TokenClaims>(expiredToken),
      ).resolves.toBeUndefined();
    });
  });
});
