import { Logger, Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Env } from '../../config/env.js';
import { MercadoLivreAccount } from './account.entity.js';
import { HttpMercadoLivreClient } from './client/http-mercado-livre.client.js';
import { MercadoLivreClient } from './client/mercado-livre.client.js';
import { MockMercadoLivreClient } from './client/mock-mercado-livre.client.js';
import { IntegrationController } from './integration.controller.js';
import { IntegrationService } from './integration.service.js';

@Module({
  imports: [TypeOrmModule.forFeature([MercadoLivreAccount])],
  controllers: [IntegrationController],
  providers: [
    IntegrationService,
    {
      provide: MercadoLivreClient,
      inject: [Env],
      useFactory: (env: Env): MercadoLivreClient => {
        const real = env.MERCADO_LIVRE_DRIVER === 'http';
        new Logger('MercadoLivre').log(
          real
            ? 'Usando a API real do Mercado Livre'
            : 'Mercado Livre simulado: nenhuma requisição externa será feita',
        );
        return real
          ? new HttpMercadoLivreClient(env)
          : new MockMercadoLivreClient(env);
      },
    },
  ],
  exports: [IntegrationService, MercadoLivreClient],
})
export class IntegrationModule {}
