import { Test } from '@nestjs/testing';
import { AppModule } from '@/app.module';
import { configureApp } from '@/bootstrap/configure-app';
import { INestApplication } from '@nestjs/common';
import type { Server } from 'node:http';

export async function initializeTestingApp() {
  const moduleFixture = await Test.createTestingModule({
    imports: [AppModule],
  }).compile();

  const app = moduleFixture.createNestApplication<INestApplication<Server>>();

  configureApp(app);

  await app.init();

  return app;
}
