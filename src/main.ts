import { Logger } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { AppModule } from './app.module.js';
import { setupApp } from './app.setup.js';
import { Env } from './config/env.js';

const app = await NestFactory.create<NestExpressApplication>(AppModule);
setupApp(app);
const { PORT } = app.get(Env);
await app.listen(PORT);
new Logger('Market').log(
  `API em http://localhost:${PORT}/api, documentação em /docs`,
);
