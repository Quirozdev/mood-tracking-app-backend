import { CreateUserDto } from '@/users/dtos/create-user.dto';
import { INestApplication } from '@nestjs/common';
import type { Server } from 'node:http';
import request from 'supertest';
import { API_ROUTES } from './api-routes.const';
import { validUserCredentials } from '../fixtures/user.fixture';
import { TokensService } from '@/auth/tokens.service';

function getUserId(body: unknown): string {
  if (
    typeof body !== 'object' ||
    body === null ||
    !('id' in body) ||
    typeof body.id !== 'string'
  ) {
    throw new Error('User registration response does not contain a valid ID');
  }

  return body.id;
}

export async function createAuthenticatedUser(
  app: INestApplication<Server>,
  credentials: CreateUserDto = validUserCredentials,
): Promise<{ accessToken: string; credentials: CreateUserDto }> {
  const response = await request(app.getHttpServer())
    .post(API_ROUTES.users)
    .send(credentials)
    .expect(201);

  const userId = getUserId(response.body);

  const tokensService = app.get(TokensService);

  const accessToken = await tokensService.generateAccessToken({ sub: userId });

  return { accessToken, credentials };
}
