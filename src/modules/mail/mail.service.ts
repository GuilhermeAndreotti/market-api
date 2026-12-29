import { Injectable, Logger } from '@nestjs/common';
import axios from 'axios';
import { Env } from '../../config/env.js';

/** Modelo "novo administrador" cadastrado na Brevo. */
const WELCOME_TEMPLATE_ID = 2;

@Injectable()
export class MailService {
  private readonly logger = new Logger(MailService.name);

  constructor(private readonly env: Env) {}

  /** Devolve se o e-mail saiu; uma falha aqui não desfaz o cadastro. */
  async sendWelcome(to: {
    login: string;
    name: string;
    password: string;
  }): Promise<boolean> {
    const { SEND_IN_BLUE_KEY, SEND_IN_BLUE_SENDER, SEND_IN_BLUE_URL } =
      this.env;
    if (!SEND_IN_BLUE_KEY || !SEND_IN_BLUE_SENDER) return false;
    try {
      await axios.post(
        SEND_IN_BLUE_URL,
        {
          sender: { email: SEND_IN_BLUE_SENDER, name: 'Market' },
          to: [{ email: to.login }],
          templateId: WELCOME_TEMPLATE_ID,
          params: { ...to, redirect: this.env.FRONT_END_URL },
        },
        { headers: { 'api-key': SEND_IN_BLUE_KEY }, timeout: 10_000 },
      );
      return true;
    } catch (error) {
      this.logger.error(
        `Falha ao enviar e-mail de boas-vindas: ${(error as Error).message}`,
      );
      return false;
    }
  }
}
