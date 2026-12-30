import { ValidationPipe } from '@nestjs/common';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import helmet from 'helmet';
import { env } from './config/env';

/** HTTP settings shared by the real server and the end-to-end tests. */
export function configureApp(app: NestExpressApplication) {
  app.set('trust proxy', env.trustProxy);
  app.use(helmet());
  app.enableCors({ origin: env.corsOrigins });
  app.setGlobalPrefix('api');
  app.useGlobalPipes(
    new ValidationPipe({
      transform: true, // turn JSON into DTO classes
      whitelist: true, // drop fields that are not in the DTO
    }),
  );
  app.enableShutdownHooks(); // close database connections cleanly

  if (env.swaggerEnabled) {
    const config = new DocumentBuilder()
      .setTitle('Mbolea Kiganjani API')
      .setDescription(
        'Fertilizer booking over USSD. Sellers manage shops, stock and ' +
          'orders here; farmers order through the USSD callback.\n\n' +
          'Demo login (after `npm run db:seed:demo`): 0712000001 / Mbolea123!',
      )
      .setVersion('1.0')
      .addBearerAuth()
      .build();
    SwaggerModule.setup('docs', app, () =>
      SwaggerModule.createDocument(app, config),
    );
  }
}
