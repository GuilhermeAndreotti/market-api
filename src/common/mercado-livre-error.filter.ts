import {
  type ArgumentsHost,
  BadGatewayException,
  Catch,
  UnprocessableEntityException,
} from '@nestjs/common';
import { BaseExceptionFilter } from '@nestjs/core';
import { MercadoLivreError } from '../modules/integration/client/mercado-livre.client.js';

/**
 * Recusa do anúncio (400) vira 422, com o motivo dado pelo Mercado Livre; o
 * resto vira 502. Um 401 de lá não pode virar 401 aqui: derrubaria a sessão.
 */
@Catch(MercadoLivreError)
export class MercadoLivreErrorFilter extends BaseExceptionFilter {
  catch(error: MercadoLivreError, host: ArgumentsHost): void {
    const message = `Mercado Livre: ${error.message}`;
    super.catch(
      error.status === 400
        ? new UnprocessableEntityException(message)
        : new BadGatewayException(message),
      host,
    );
  }
}
