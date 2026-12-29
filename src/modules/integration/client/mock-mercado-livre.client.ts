import { randomInt } from 'node:crypto';
import type { Env } from '../../../config/env.js';
import {
  type ItemUpdate,
  MercadoLivreClient,
  MercadoLivreError,
  type NewItem,
  type OAuthTokens,
  type PublishedItem,
  type Question,
} from './mercado-livre.client.js';

const HOUR = 60 * 60 * 1000;

const SAMPLE_QUESTIONS = [
  { text: 'Boa tarde! Aceita troca por carro de menor valor?', hoursAgo: 2 },
  { text: 'Ainda está disponível? Posso ver no sábado de manhã?', hoursAgo: 5 },
  {
    text: 'Tem alguma multa ou débito pendente?',
    hoursAgo: 27,
    answer: 'Olá! Nenhum débito, documentação toda em dia.',
  },
  { text: 'Faz financiamento com entrada de 30%?', hoursAgo: 31 },
  {
    text: 'As revisões foram feitas na concessionária?',
    hoursAgo: 52,
    answer: 'Sim, todas, com o manual carimbado.',
  },
];

/**
 * Simula o Mercado Livre em memória, sem nenhuma requisição externa. Recusa os
 * mesmos erros óbvios da API real, para o fluxo de falha também ser testável.
 * As respostas às perguntas se perdem ao reiniciar.
 */
export class MockMercadoLivreClient extends MercadoLivreClient {
  private readonly answers = new Map<
    string,
    { text: string; answeredAt: string }
  >();
  private readonly startedAt = Date.now();

  constructor(private readonly env: Env) {
    super();
  }

  authorizationUrl(state: string): string {
    const query = new URLSearchParams({ code: 'MOCK-CODE', state });
    return `${this.env.redirectUri}?${query}`;
  }

  async exchangeCode(code: string): Promise<OAuthTokens> {
    if (code !== 'MOCK-CODE') {
      throw new MercadoLivreError('Código de autorização inválido.', 400);
    }
    return this.tokens();
  }

  async refreshTokens(): Promise<OAuthTokens> {
    return this.tokens();
  }

  async createItem(_token: string, item: NewItem): Promise<PublishedItem> {
    this.validate(item);
    return { id: `MOCK${randomInt(1e9, 1e10)}`, permalink: null };
  }

  async updateItem(
    _token: string,
    _itemId: string,
    item: ItemUpdate,
  ): Promise<void> {
    this.validate(item);
  }

  async createDescription(): Promise<void> {}

  async updateDescription(): Promise<void> {}

  async closeItem(): Promise<void> {}

  /** Cada anúncio recebe sempre o mesmo trecho das perguntas de exemplo. */
  async listQuestions(_token: string, itemId: string): Promise<Question[]> {
    const seed = Number(itemId.replace(/\D/g, '').slice(-6)) || 0;
    const amount = seed % 4;
    const start = seed % SAMPLE_QUESTIONS.length;
    return Array.from({ length: amount }, (_, index) => {
      const position = (start + index) % SAMPLE_QUESTIONS.length;
      const sample = SAMPLE_QUESTIONS[position];
      const id = `${itemId.replace(/\D/g, '')}${position}`;
      const askedAt = this.startedAt - sample.hoursAgo * HOUR - seed * 1000;
      const answer =
        this.answers.get(id) ??
        (sample.answer
          ? {
              text: sample.answer,
              answeredAt: new Date(askedAt + HOUR).toISOString(),
            }
          : null);
      return {
        id,
        text: sample.text,
        answered: answer !== null,
        askedAt: new Date(askedAt).toISOString(),
        answer,
      };
    }).sort((a, b) => Date.parse(b.askedAt) - Date.parse(a.askedAt));
  }

  async answerQuestion(
    _token: string,
    questionId: string,
    text: string,
  ): Promise<void> {
    this.answers.set(questionId, {
      text,
      answeredAt: new Date().toISOString(),
    });
  }

  private tokens(): OAuthTokens {
    return {
      accessToken: 'mock-access-token',
      refreshToken: 'mock-refresh-token',
      expiresInSeconds: 6 * 60 * 60,
      sellerId: 'Conta simulada',
    };
  }

  private validate(item: ItemUpdate): void {
    if (!item.title || item.title.length > 60) {
      throw new MercadoLivreError(
        'O título precisa ter entre 1 e 60 caracteres.',
        400,
      );
    }
    if (!item.pictures.length) {
      throw new MercadoLivreError('O anúncio precisa de ao menos 1 foto.', 400);
    }
    if (!(item.price > 0)) {
      throw new MercadoLivreError('O preço precisa ser maior que zero.', 400);
    }
  }
}
