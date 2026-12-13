import { CreateUserDto } from '@/users/dtos/create-user.dto';
import { INestApplication } from '@nestjs/common';
import type { Server } from 'node:http';
import request from 'supertest';
import { API_ROUTES } from './api-routes.const';

const defaultCredentials = {
  email: 'test@email.com',
  password: 'Password1234.',
};

export async function createAuthenticatedUser(
  app: INestApplication<Server>,
  credentials: CreateUserDto = defaultCredentials,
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

  if (
    typeof body !== 'object' ||
    body === null ||
    !('accessToken' in body) ||
    typeof body.accessToken !== 'string'
  ) {
    throw new Error('Login response does not contain a valid access token');
  }

  return { accessToken: body.accessToken, credentials };
}
