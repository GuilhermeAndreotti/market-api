import { Logger } from '@nestjs/common';
import axios, { type AxiosInstance, isAxiosError } from 'axios';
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

const API_URL = 'https://api.mercadolibre.com';
const AUTH_URL = 'https://auth.mercadolivre.com.br/authorization';

interface TokenResponse {
  access_token: string;
  refresh_token: string;
  expires_in?: number;
  user_id?: number;
}

interface QuestionResponse {
  id: number;
  text: string;
  status: string;
  date_created: string;
  answer?: { text: string; date_created: string } | null;
}

interface ErrorResponse {
  message?: string;
  error?: string;
  cause?: { message?: string }[] | string;
}

/** Cliente da API real. Só é criado com MERCADO_LIVRE_DRIVER=http. */
export class HttpMercadoLivreClient extends MercadoLivreClient {
  private readonly logger = new Logger(HttpMercadoLivreClient.name);
  private readonly http: AxiosInstance;

  constructor(
    private readonly env: Env,
    baseURL = API_URL,
  ) {
    super();
    this.http = axios.create({ baseURL, timeout: 20_000 });
  }

  authorizationUrl(state: string): string {
    const query = new URLSearchParams({
      response_type: 'code',
      client_id: this.env.CLIENT_ID,
      redirect_uri: this.env.redirectUri,
      state,
    });
    return `${AUTH_URL}?${query}`;
  }

  exchangeCode(code: string): Promise<OAuthTokens> {
    return this.requestTokens({
      grant_type: 'authorization_code',
      code,
      redirect_uri: this.env.redirectUri,
    });
  }

  refreshTokens(refreshToken: string): Promise<OAuthTokens> {
    return this.requestTokens({
      grant_type: 'refresh_token',
      refresh_token: refreshToken,
    });
  }

  async createItem(token: string, item: NewItem): Promise<PublishedItem> {
    const data = await this.call<{ id: string; permalink?: string }>(
      token,
      'post',
      '/items',
      item,
    );
    return { id: data.id, permalink: data.permalink ?? null };
  }

  async updateItem(
    token: string,
    itemId: string,
    item: ItemUpdate,
  ): Promise<void> {
    await this.call(token, 'put', `/items/${itemId}`, item);
  }

  async createDescription(
    token: string,
    itemId: string,
    text: string,
  ): Promise<void> {
    await this.call(token, 'post', `/items/${itemId}/description`, {
      plain_text: text,
    });
  }

  async updateDescription(
    token: string,
    itemId: string,
    text: string,
  ): Promise<void> {
    await this.call(
      token,
      'put',
      `/items/${itemId}/description?api_version=2`,
      { plain_text: text },
    );
  }

  async closeItem(token: string, itemId: string): Promise<void> {
    try {
      await this.call(token, 'put', `/items/${itemId}`, { status: 'closed' });
    } catch (error) {
      if (error instanceof MercadoLivreError && error.status === 404) return;
      throw error;
    }
    try {
      await this.call(token, 'put', `/items/${itemId}`, { deleted: 'true' });
    } catch (error) {
      // Já está encerrado: fora do ar para compradores, só não foi excluído.
      this.logger.warn(
        `Anúncio ${itemId} encerrado, mas não excluído: ${(error as Error).message}`,
      );
    }
  }

  async listQuestions(token: string, itemId: string): Promise<Question[]> {
    const { questions } = await this.call<{ questions: QuestionResponse[] }>(
      token,
      'get',
      `/questions/search?item_id=${itemId}`,
    );
    return questions
      .map((question) => ({
        id: String(question.id),
        text: question.text,
        answered: question.status !== 'UNANSWERED',
        askedAt: question.date_created,
        answer: question.answer
          ? {
              text: question.answer.text,
              answeredAt: question.answer.date_created,
            }
          : null,
      }))
      .sort((a, b) => Date.parse(b.askedAt) - Date.parse(a.askedAt));
  }

  async answerQuestion(
    token: string,
    questionId: string,
    text: string,
  ): Promise<void> {
    await this.call(token, 'post', '/answers', {
      question_id: Number(questionId),
      text,
    });
  }

  private async requestTokens(
    grant: Record<string, string>,
  ): Promise<OAuthTokens> {
    const data = await this.call<TokenResponse>(null, 'post', '/oauth/token', {
      client_id: this.env.CLIENT_ID,
      client_secret: this.env.CLIENT_SECRET,
      ...grant,
    });
    return {
      accessToken: data.access_token,
      refreshToken: data.refresh_token,
      expiresInSeconds: data.expires_in ?? 6 * 60 * 60,
      sellerId: data.user_id ? String(data.user_id) : null,
    };
  }

  private async call<T>(
    token: string | null,
    method: 'get' | 'post' | 'put',
    url: string,
    body?: unknown,
  ): Promise<T> {
    try {
      const { data } = await this.http.request<T>({
        method,
        url,
        data: body,
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      return data;
    } catch (error) {
      // O erro do axios carrega token e client_secret: não o registre inteiro.
      const failure = toMercadoLivreError(error);
      this.logger.error(
        `${method.toUpperCase()} ${url.split('?')[0]} -> ${failure.status ?? 'sem resposta'}: ${failure.message}`,
      );
      throw failure;
    }
  }
}

function toMercadoLivreError(error: unknown): MercadoLivreError {
  if (!isAxiosError<ErrorResponse>(error) || !error.response) {
    return new MercadoLivreError(
      'O Mercado Livre não respondeu. Tente de novo em instantes.',
    );
  }
  const { data, status } = error.response;
  const causes = Array.isArray(data?.cause)
    ? data.cause.flatMap((cause) => cause.message ?? [])
    : [];
  const message = causes.join(' ') || data?.message || data?.error;
  return new MercadoLivreError(
    message || `O Mercado Livre respondeu com erro ${status}.`,
    status,
  );
}
