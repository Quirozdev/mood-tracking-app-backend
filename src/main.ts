import { NestFactory } from '@nestjs/core';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { AppModule } from '@/app.module';
import { NestExpressApplication } from '@nestjs/platform-express';
import { ConfigService } from '@nestjs/config';
import { configureApp } from '@/bootstrap/configure-app';

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule);

  const config = app.get(ConfigService);

  app.enableShutdownHooks();

  configureApp(app);

  const swaggerConfig = new DocumentBuilder()
    .setTitle('Mood Tracking App API')
    .setDescription('API for Mood Tracking App project')
    .setVersion('1.0')
    .addTag('Users')
    .addBearerAuth({
      type: 'http',
      scheme: 'bearer',
      bearerFormat: 'JWT',
      in: 'header',
      name: 'Authorization',
      description: 'Enter your Bearer token',
    })
    .addSecurityRequirements('bearer')
    .build();

  const document = SwaggerModule.createDocument(app, swaggerConfig);

  SwaggerModule.setup('docs', app, document, {
    useGlobalPrefix: true,
    swaggerOptions: {
      persistAuthorization: true,
    },
  });

  const PORT = config.getOrThrow<number>('app.port');

  await app.listen(PORT, '0.0.0.0', () => {
    console.log(`Running at port: ${PORT} (${config.get('app.nodeEnv')} mode)`);
  });
}

bootstrap();
