import { CreateUserDto } from '@/users/dtos/create-user.dto';
import { INestApplication } from '@nestjs/common';
import type { Server } from 'node:http';
import request from 'supertest';
import { API_ROUTES } from './api-routes.const';
import { validUserCredentials } from '../fixtures/user.fixture';
import { getAccessToken } from './get-access-token';

export async function createAuthenticatedUser(
  app: INestApplication<Server>,
  credentials: CreateUserDto = validUserCredentials,
): Promise<{ accessToken: string; credentials: CreateUserDto }> {
  await request(app.getHttpServer())
    .post(API_ROUTES.users)
    .send(credentials)
    .expect(201);

  const loginResponse = await request(app.getHttpServer())
    .post(API_ROUTES.authLogin)
    .send(credentials)
    .expect(200);

  const body: unknown = loginResponse.body;

  const accessToken = getAccessToken(body);

  return { accessToken, credentials };
}
