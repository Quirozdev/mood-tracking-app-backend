import { INestApplication } from '@nestjs/common';
import type { Server } from 'node:http';
import { initializeTestingApp } from './utils/initialize-testing-app';
import { API_ROUTES } from './utils/api-routes.const';
import request from 'supertest';

describe('Health (e2e)', () => {
  let app: INestApplication<Server>;

  beforeAll(async () => {
    app = await initializeTestingApp();
  });

  describe(`GET ${API_ROUTES.healthLive}`, () => {
    it('should report that the application is running', async () => {
      const response = await request(app.getHttpServer())
        .get(API_ROUTES.healthLive)
        .expect(200);

      const body: unknown = response.body;

      expect(body).toEqual({ status: 'ok', info: {}, error: {}, details: {} });
    });
  });

  describe(`GET ${API_ROUTES.healthReady}`, () => {
    it('should report that the database is available', async () => {
      const response = await request(app.getHttpServer())
        .get(API_ROUTES.healthReady)
        .expect(200);

      const body: unknown = response.body;

      expect(body).toEqual({
        status: 'ok',
        info: {
          database: {
            status: 'up',
          },
        },
        error: {},
        details: {
          database: {
            status: 'up',
          },
        },
      });
    });
  });

  afterAll(async () => {
    await app.close();
  });
});
