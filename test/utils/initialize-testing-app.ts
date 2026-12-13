import { Test } from '@nestjs/testing';
import { AppModule } from '@/app.module';
import { configureApp } from '@/bootstrap/configure-app';

export async function initializeTestingApp() {
  const moduleFixture = await Test.createTestingModule({
    imports: [AppModule],
  }).compile();

  const app = moduleFixture.createNestApplication();

  configureApp(app);

  await app.init();

  return app;
}
