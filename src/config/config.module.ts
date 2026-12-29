import 'dotenv/config';
import { Global, Module } from '@nestjs/common';
import { Env, loadEnv } from './env.js';

@Global()
@Module({
  providers: [{ provide: Env, useFactory: () => loadEnv() }],
  exports: [Env],
})
export class ConfigModule {}
