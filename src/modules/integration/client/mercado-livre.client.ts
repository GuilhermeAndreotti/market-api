export interface OAuthTokens {
  accessToken: string;
  refreshToken: string;
  expiresInSeconds: number;
  sellerId: string | null;
}

export interface ItemAttribute {
  id: string;
  value_name: string;
}

/** Campos aceitos tanto na criação quanto na edição do anúncio. */
export interface ItemUpdate {
  title: string;
  price: number;
  pictures: { source: string }[];
  attributes: ItemAttribute[];
}

export interface NewItem extends ItemUpdate {
  category_id: string;
  currency_id: string;
  listing_type_id: string;
  available_quantity: number;
  channels: string[];
  location: { city: { id: string } };
}

export interface PublishedItem {
  id: string;
  permalink: string | null;
}

export interface Question {
  id: string;
  text: string;
  answered: boolean;
  askedAt: string;
  answer: { text: string; answeredAt: string } | null;
}

/** Recusa ou falha do Mercado Livre, já com a mensagem que o usuário vê. */
export class MercadoLivreError extends Error {
  constructor(
    message: string,
    /** Status HTTP devolvido; undefined se nem houve resposta. */
    readonly status?: number,
  ) {
    super(message);
    this.name = 'MercadoLivreError';
  }
}

/**
 * Tudo o que o sistema usa do Mercado Livre. `MockMercadoLivreClient` simula em
 * memória; `HttpMercadoLivreClient` é o único arquivo que fala com a API real.
 */
export abstract class MercadoLivreClient {
  abstract authorizationUrl(state: string): string;
  abstract exchangeCode(code: string): Promise<OAuthTokens>;
  abstract refreshTokens(refreshToken: string): Promise<OAuthTokens>;
  abstract createItem(token: string, item: NewItem): Promise<PublishedItem>;
  abstract updateItem(
    token: string,
    itemId: string,
    item: ItemUpdate,
  ): Promise<void>;
  abstract createDescription(
    token: string,
    itemId: string,
    text: string,
  ): Promise<void>;
  abstract updateDescription(
    token: string,
    itemId: string,
    text: string,
  ): Promise<void>;
  /** Encerra e exclui. Não falha se o anúncio já não existir. */
  abstract closeItem(token: string, itemId: string): Promise<void>;
  /** Mais recentes primeiro. */
  abstract listQuestions(token: string, itemId: string): Promise<Question[]>;
  abstract answerQuestion(
    token: string,
    questionId: string,
    text: string,
  ): Promise<void>;
}
