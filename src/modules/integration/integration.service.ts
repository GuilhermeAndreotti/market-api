import {
  BadRequestException,
  ConflictException,
  Injectable,
  Logger,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Cron, CronExpression } from '@nestjs/schedule';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Env } from '../../config/env.js';
import { MercadoLivreAccount } from './account.entity.js';
import {
  MercadoLivreClient,
  type OAuthTokens,
} from './client/mercado-livre.client.js';

/** Renova antes de vencer, para um token não morrer no meio de uma publicação. */
const REFRESH_MARGIN_MS = 10 * 60 * 1000;

@Injectable()
export class IntegrationService {
  private readonly logger = new Logger(IntegrationService.name);
  private refreshing: Promise<string> | null = null;

  constructor(
    @InjectRepository(MercadoLivreAccount)
    private readonly accounts: Repository<MercadoLivreAccount>,
    private readonly client: MercadoLivreClient,
    private readonly jwt: JwtService,
    private readonly env: Env,
  ) {}

  async status() {
    const account = await this.findAccount();
    return {
      driver: this.env.MERCADO_LIVRE_DRIVER,
      connected: account !== null,
      sellerId: account?.sellerId ?? null,
      connectedAt: account?.connectedAt ?? null,
      maxListings: this.env.MERCADO_LIVRE_MAX_LISTINGS,
    };
  }

  /** O `state` assinado impede que alguém conecte outra conta com um link pronto. */
  async authorizationUrl(adminId: string): Promise<{ url: string }> {
    const state = await this.jwt.signAsync(
      { sub: adminId, use: 'oauth' },
      { expiresIn: '15m' },
    );
    return { url: this.client.authorizationUrl(state) };
  }

  async connect(adminId: string, code: string, state: string) {
    const payload = await this.jwt
      .verifyAsync<{ sub: string; use?: string }>(state)
      .catch(() => null);
    if (payload?.use !== 'oauth' || payload.sub !== adminId) {
      throw new BadRequestException(
        'A autorização expirou ou não partiu desta sessão. Conecte de novo.',
      );
    }
    const tokens = await this.client.exchangeCode(code);
    await this.accounts.upsert(
      {
        driver: this.env.MERCADO_LIVRE_DRIVER,
        connectedAt: new Date(),
        ...this.toColumns(tokens),
      },
      ['driver'],
    );
    return this.status();
  }

  async disconnect(): Promise<void> {
    await this.accounts.delete({ driver: this.env.MERCADO_LIVRE_DRIVER });
  }

  async isConnected(): Promise<boolean> {
    return (await this.findAccount()) !== null;
  }

  /** Token pronto para uso, renovado se estiver perto de vencer. */
  async accessToken(): Promise<string> {
    const account = await this.findAccount();
    if (!account) {
      throw new ConflictException(
        'Nenhuma conta do Mercado Livre conectada. Conecte em Integração.',
      );
    }
    if (account.expiresAt.getTime() - Date.now() > REFRESH_MARGIN_MS) {
      return account.accessToken;
    }
    return this.refresh(account);
  }

  /**
   * O refresh token perde a validade depois de alguns meses parado; renovar de
   * tempos em tempos mantém a conta conectada mesmo sem uso.
   */
  @Cron(CronExpression.EVERY_4_HOURS)
  async keepAlive(): Promise<void> {
    const account = await this.findAccount();
    if (!account) return;
    await this.refresh(account).catch((error: Error) =>
      this.logger.error(`Falha ao renovar o token: ${error.message}`),
    );
  }

  /** O refresh token vale uma vez só: chamadas simultâneas dividem a renovação. */
  private refresh(account: MercadoLivreAccount): Promise<string> {
    this.refreshing ??= (async () => {
      const current = await this.findAccount();
      if (current && current.refreshToken !== account.refreshToken) {
        return current.accessToken; // outra chamada acabou de renovar
      }
      const tokens = await this.client.refreshTokens(account.refreshToken);
      await this.accounts.update(account.id, this.toColumns(tokens));
      return tokens.accessToken;
    })().finally(() => {
      this.refreshing = null;
    });
    return this.refreshing;
  }

  private findAccount(): Promise<MercadoLivreAccount | null> {
    return this.accounts.findOneBy({ driver: this.env.MERCADO_LIVRE_DRIVER });
  }

  private toColumns(tokens: OAuthTokens) {
    return {
      accessToken: tokens.accessToken,
      refreshToken: tokens.refreshToken,
      expiresAt: new Date(Date.now() + tokens.expiresInSeconds * 1000),
      ...(tokens.sellerId && { sellerId: tokens.sellerId }),
    };
  }
}
