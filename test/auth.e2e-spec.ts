import { INestApplication } from '@nestjs/common';
import type { Server } from 'node:http';
import { DataSource } from 'typeorm';
import { initializeTestingApp } from './utils/initialize-testing-app';
import { cleanDatabase } from './utils/clean-database';
import { API_ROUTES } from './utils/api-routes.const';
import request from 'supertest';
import { validUserCredentials } from './fixtures/user.fixture';
import { getAccessToken } from './utils/get-access-token';
import { createAuthenticatedUser } from './utils/create-authenticated-user';

const REFRESH_COOKIE_NAME = 'refreshToken';

function getSetCookieHeader(headers: string[] | string | undefined): string {
  const cookies = Array.isArray(headers) ? headers : headers ? [headers] : [];

  const cookie = cookies.find((value) =>
    value.startsWith(`${REFRESH_COOKIE_NAME}=`),
  );

  if (!cookie) {
    throw new Error(`${REFRESH_COOKIE_NAME} cookie was not found`);
  }

  return cookie;
}

function getCookiePair(cookieHeader: string): string {
  const [cookiePair] = cookieHeader.split(';');

  if (cookiePair === undefined) {
    throw new Error('Invalid cookie header');
  }

  return cookiePair;
}

describe('Auth (e2e)', () => {
  let app: INestApplication<Server>;
  let dataSource: DataSource;

  beforeAll(async () => {
    app = await initializeTestingApp();
    dataSource = app.get<DataSource>(DataSource);
  });

  beforeEach(async () => {
    await cleanDatabase(dataSource);
  });

  describe(`POST ${API_ROUTES.authLogin}`, () => {
    it('should authenticate a user and return an access token', async () => {
      await request(app.getHttpServer())
        .post(API_ROUTES.users)
        .send(validUserCredentials)
        .expect(201);

      const response = await request(app.getHttpServer())
        .post(API_ROUTES.authLogin)
        .send({ ...validUserCredentials, email: '  TEST@EMAIL.COM ' })
        .expect(200);

      const accessToken = getAccessToken(response.body);

      expect(accessToken.length).toBeGreaterThan(0);

      expect(response.body).not.toHaveProperty('refreshToken');

      const refreshCookie = getSetCookieHeader(response.headers['set-cookie']);

      expect(refreshCookie).toMatch(/^refreshToken=.+;/);
      expect(refreshCookie).toMatch(/;\s*HttpOnly(?:;|$)/i);
      expect(refreshCookie).toMatch(/;\s*Secure(?:;|$)/i);
      expect(refreshCookie).toMatch(/;\s*SameSite=None(?:;|$)/i);
      expect(refreshCookie).toMatch(/;\s*Path=\/api\/v1\/auth(?:;|$)/i);
    });

    it('should reject invalid email addresses', async () => {
      await request(app.getHttpServer())
        .post(API_ROUTES.authLogin)
        .send({ ...validUserCredentials, email: 'invalid-email' })
        .expect(400);
    });

    it('should reject invalid credentials with the same error response', async () => {
      await request(app.getHttpServer())
        .post(API_ROUTES.users)
        .send(validUserCredentials)
        .expect(201);

      const unknownEmailResponse = await request(app.getHttpServer())
        .post(API_ROUTES.authLogin)
        .send({
          email: 'unknown@email.com',
          password: validUserCredentials.password,
        })
        .expect(401);

      const incorrectPasswordResponse = await request(app.getHttpServer())
        .post(API_ROUTES.authLogin)
        .send({ ...validUserCredentials, password: 'WrongPassword123.' })
        .expect(401);

      const unknownEmailBody: unknown = unknownEmailResponse.body;
      const incorrectPasswordBody: unknown = incorrectPasswordResponse.body;

      expect(incorrectPasswordBody).toEqual(unknownEmailBody);
    });

    it('should reject passwords longer than 55 characters', async () => {
      await request(app.getHttpServer())
        .post(API_ROUTES.authLogin)
        .send({ ...validUserCredentials, password: 'a'.repeat(56) })
        .expect(400);
    });

    it('should reject unexpected properties', async () => {
      await request(app.getHttpServer())
        .post(API_ROUTES.authLogin)
        .send({ ...validUserCredentials, role: 'admin' })
        .expect(400);
    });
  });

  describe(`GET ${API_ROUTES.authMe}`, () => {
    it('should return the authenticated user profile', async () => {
      const { accessToken, credentials } = await createAuthenticatedUser(app);

      const response = await request(app.getHttpServer())
        .get(API_ROUTES.authMe)
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(200);

      const body: unknown = response.body;

      expect(body).toEqual(
        expect.objectContaining({
          email: credentials.email,
          name: null,
          avatarUrl: null,
        }),
      );

      expect(body).not.toHaveProperty('password');
    });

    it('should reject unauthenticated requests', async () => {
      await request(app.getHttpServer()).get(API_ROUTES.authMe).expect(401);
    });

    it('should reject invalid access tokens', async () => {
      await request(app.getHttpServer())
        .get(API_ROUTES.authMe)
        .set('Authorization', 'Bearer invalid-token')
        .expect(401);
    });
  });

  describe(`POST ${API_ROUTES.authRefreshTokens}`, () => {
    it('should issue new tokens using a valid refresh cookie', async () => {
      await request(app.getHttpServer())
        .post(API_ROUTES.users)
        .send(validUserCredentials)
        .expect(201);

      const loginResponse = await request(app.getHttpServer())
        .post(API_ROUTES.authLogin)
        .send(validUserCredentials)
        .expect(200);

      const originalCookie = getCookiePair(
        getSetCookieHeader(loginResponse.header['set-cookie']),
      );

      const refreshResponse = await request(app.getHttpServer())
        .post(API_ROUTES.authRefreshTokens)
        .set('Cookie', originalCookie)
        .expect(200);

      const accessToken = getAccessToken(refreshResponse.body);

      expect(accessToken.length).toBeGreaterThan(0);

      const refreshedCookie = getSetCookieHeader(
        refreshResponse.headers['set-cookie'],
      );

      expect(refreshedCookie).toMatch(/^refreshToken=.+;/);

      await request(app.getHttpServer())
        .get(API_ROUTES.authMe)
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(200);
    });

    it('should reject requuests without a refresh cookie', async () => {
      await request(app.getHttpServer())
        .post(API_ROUTES.authRefreshTokens)
        .expect(401);
    });

    it('should reject invalid refresh tokens', async () => {
      await request(app.getHttpServer())
        .post(API_ROUTES.authRefreshTokens)
        .set('Cookie', `${REFRESH_COOKIE_NAME}=invalid-token`)
        .expect(401);
    });
  });

  describe(`POST ${API_ROUTES.authLogout}`, () => {
    it('should clear the refresh token cookie', async () => {
      const { accessToken } = await createAuthenticatedUser(app);

      const response = await request(app.getHttpServer())
        .post(API_ROUTES.authLogout)
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(204);

      const clearedCookie = getSetCookieHeader(response.headers['set-cookie']);

      expect(clearedCookie).toMatch(/^refreshToken=;/);
      expect(clearedCookie).toMatch(/;\s*HttpOnly(?:;|$)/i);
      expect(clearedCookie).toMatch(/;\s*Secure(?:;|$)/i);
      expect(clearedCookie).toMatch(/;\s*SameSite=None(?:;|$)/i);
      expect(clearedCookie).toMatch(/;\s*Path=\/api\/v1\/auth(?:;|$)/i);
    });
  });

  afterAll(async () => {
    await app.close();
  });
});
