import { resolve } from 'node:path';
import { ValidationPipe } from '@nestjs/common';
import { HttpAdapterHost } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import helmet from 'helmet';
import { MercadoLivreErrorFilter } from './common/mercado-livre-error.filter.js';
import { Env } from './config/env.js';

/** Tudo o que vale para a aplicação inteira; os testes e2e usam a mesma função. */
export function setupApp(app: NestExpressApplication): void {
  const env = app.get(Env);

  // As fotos são exibidas pelo front, que roda em outra origem.
  app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
  app.enableCors({ origin: env.FRONT_END_URL });
  app.useStaticAssets(resolve(env.UPLOADS_DIR), {
    prefix: '/uploads',
    index: false,
    immutable: true,
    maxAge: '30d',
  });
  app.setGlobalPrefix('api');
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );
  app.useGlobalFilters(
    new MercadoLivreErrorFilter(app.get(HttpAdapterHost).httpAdapter),
  );
  app.enableShutdownHooks();

  const config = new DocumentBuilder()
    .setTitle('Market API')
    .setDescription('Estoque de veículos e anúncios no Mercado Livre')
    .setVersion('2.0')
    .addBearerAuth()
    .build();
  SwaggerModule.setup('docs', app, () =>
    SwaggerModule.createDocument(app, config),
  );
}
