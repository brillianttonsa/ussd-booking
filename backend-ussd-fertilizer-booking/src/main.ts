import { Logger } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { AppModule } from './app.module';
import { configureApp } from './app.setup';
import { env } from './config/env';

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule);
  configureApp(app);
  await app.listen(env.port);

  const logger = new Logger('Bootstrap');
  logger.log(`API: http://localhost:${env.port}/api`);
  if (env.swaggerEnabled) logger.log(`Docs: http://localhost:${env.port}/docs`);
}

void bootstrap();
