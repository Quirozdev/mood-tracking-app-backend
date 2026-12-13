import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { DataSource } from 'typeorm';
import { cleanDatabase } from './utils/clean-database';
import { initializeTestingApp } from './utils/initialize-testing-app';
import { User } from '@/users/entities/user.entity';
import type { Server } from 'node:http';
import { API_ROUTES } from './utils/api-routes.const';
import { createAuthenticatedUser } from './utils/create-authenticated-user';
import { validUserCredentials } from './fixtures/user.fixture';

const VALID_PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAAEElEQVR4AQEFAPr/AAAAAAAABQABZHiVOAAAAABJRU5ErkJggg==',
  'base64',
);

const MAX_AVATAR_SIZE = 250 * 1024;

describe('Users (e2e)', () => {
  let app: INestApplication<Server>;
  let dataSource: DataSource;

  beforeAll(async () => {
    app = await initializeTestingApp();
    dataSource = app.get<DataSource>(DataSource);
  });

  beforeEach(async () => {
    await cleanDatabase(dataSource);
  });

  describe(`POST ${API_ROUTES.users}`, () => {
    it('should create a user and return its public profile', async () => {
      const payload = {
        ...validUserCredentials,
        email: '  TEST@EMAIL.COM ',
      };

      const response = await request(app.getHttpServer())
        .post(API_ROUTES.users)
        .send(payload)
        .expect(201);

      const body: unknown = response.body;

      expect(body).toEqual(
        expect.objectContaining({
          id: expect.any(String) as unknown,
          email: 'test@email.com',
          name: null,
          avatarUrl: null,
        }),
      );

      expect(body).not.toHaveProperty('password');

      const user = await dataSource
        .getRepository(User)
        .findOneByOrFail({ email: 'test@email.com' });

      expect(user.password).not.toBe(payload.password);
    });

    it('should reject an invalid email', async () => {
      await request(app.getHttpServer())
        .post(API_ROUTES.users)
        .send({ ...validUserCredentials, email: 'invalid-email' })
        .expect(400);
    });

    it('should reject a weak passord', async () => {
      await request(app.getHttpServer())
        .post(API_ROUTES.users)
        .send({ ...validUserCredentials, password: 'invalid' })
        .expect(400);
    });

    it('should reject unexpected properties', async () => {
      await request(app.getHttpServer())
        .post(API_ROUTES.users)
        .send({ ...validUserCredentials, role: 'admin' })
        .expect(400);
    });

    it('should reject an email that already belongs to an user', async () => {
      await request(app.getHttpServer())
        .post(API_ROUTES.users)
        .send(validUserCredentials)
        .expect(201);

      await request(app.getHttpServer())
        .post(API_ROUTES.users)
        .send({ ...validUserCredentials, email: '  TEST@EMAIL.COM ' })
        .expect(409);
    });
  });

  describe(`PATCH ${API_ROUTES.users}/me`, () => {
    it('should update the authenticated user profile', async () => {
      const { accessToken, credentials } = await createAuthenticatedUser(app);

      const response = await request(app.getHttpServer())
        .patch(`${API_ROUTES.users}/me`)
        .set('Authorization', `Bearer ${accessToken}`)
        .send({ name: 'Updated name' })
        .expect(200);

      const body: unknown = response.body;

      expect(body).toEqual(
        expect.objectContaining({
          email: credentials.email,
          name: 'Updated name',
        }),
      );

      expect(body).not.toHaveProperty('password');

      const profileResponse = await request(app.getHttpServer())
        .get(API_ROUTES.authMe)
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(200);

      const profileBody: unknown = profileResponse.body;

      expect(profileBody).toEqual(
        expect.objectContaining({ name: 'Updated name' }),
      );
    });

    it('should reject names longer than 255 characters', async () => {
      const { accessToken } = await createAuthenticatedUser(app);

      await request(app.getHttpServer())
        .patch(`${API_ROUTES.users}/me`)
        .set('Authorization', `Bearer ${accessToken}`)
        .send({ name: 'a'.repeat(256) })
        .expect(400);
    });

    it('should reject properties other than name', async () => {
      const { accessToken } = await createAuthenticatedUser(app);

      await request(app.getHttpServer())
        .patch(`${API_ROUTES.users}/me`)
        .set('Authorization', `Bearer ${accessToken}`)
        .send({ name: 'Updated Name', email: 'another@email.com' })
        .expect(400);
    });
  });

  describe(`PUT ${API_ROUTES.users}/me/avatar`, () => {
    it('should upload an avatar and return its URL', async () => {
      const { accessToken, credentials } = await createAuthenticatedUser(app);

      const response = await request(app.getHttpServer())
        .put(`${API_ROUTES.users}/me/avatar`)
        .set('Authorization', `Bearer ${accessToken}`)
        .attach('file', VALID_PNG, {
          filename: 'avatar.png',
          contentType: 'image/png',
        })
        .expect(200);

      const body: unknown = response.body;

      expect(body).toEqual(
        expect.objectContaining({
          email: credentials.email,
          avatarUrl: expect.stringMatching(/^https?:\/\//) as unknown,
        }),
      );

      const profileResponse = await request(app.getHttpServer())
        .get(API_ROUTES.authMe)
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(200);

      const profileBody: unknown = profileResponse.body;

      expect(profileBody).toEqual(
        expect.objectContaining({
          avatarUrl: expect.stringMatching(/^https?:\/\//) as unknown,
        }),
      );
    });

    it('should reject unauthenticated requests', async () => {
      await request(app.getHttpServer())
        .put(`${API_ROUTES.users}/me/avatar`)
        .expect(401);
    });

    it('should reject requests without a file', async () => {
      const { accessToken } = await createAuthenticatedUser(app);

      await request(app.getHttpServer())
        .put(`${API_ROUTES.users}/me/avatar`)
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(400);
    });

    it('should reject unsupported file types', async () => {
      const { accessToken } = await createAuthenticatedUser(app);

      await request(app.getHttpServer())
        .put(`${API_ROUTES.users}/me/avatar`)
        .set('Authorization', `Bearer ${accessToken}`)
        .attach('file', Buffer.from('not an image'), {
          filename: 'document.txt',
          contentType: 'text/plain',
        })
        .expect(400);
    });

    it('should reject files larger than 250 KB', async () => {
      const { accessToken } = await createAuthenticatedUser(app);

      const oversizedFile = Buffer.concat([
        VALID_PNG,
        Buffer.alloc(MAX_AVATAR_SIZE + 1 - VALID_PNG.length),
      ]);

      await request(app.getHttpServer())
        .put(`${API_ROUTES.users}/me/avatar`)
        .set('Authorization', `Bearer ${accessToken}`)
        .attach('file', oversizedFile, {
          filename: 'avatar.png',
          contentType: 'image/png',
        })
        .expect(400);
    });
  });

  afterAll(async () => {
    await app.close();
  });
});
