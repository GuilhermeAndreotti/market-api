import type { JwtService } from '@nestjs/jwt';
import type { Repository } from 'typeorm';
import { Env } from '../../config/env.js';
import type { MercadoLivreAccount } from './account.entity.js';
import type { MercadoLivreClient } from './client/mercado-livre.client.js';
import { IntegrationService } from './integration.service.js';

function setup(expiresInMs: number) {
  const account = {
    id: '1',
    accessToken: 'antigo',
    refreshToken: 'r1',
    expiresAt: new Date(Date.now() + expiresInMs),
  };
  const accounts = {
    findOneBy: async () => ({ ...account }),
    update: async (_id: string, changes: object) => {
      Object.assign(account, changes);
    },
  };
  const refreshTokens = vi.fn(async () => ({
    accessToken: 'novo',
    refreshToken: 'r2',
    expiresInSeconds: 21_600,
    sellerId: null,
  }));
  const service = new IntegrationService(
    accounts as unknown as Repository<MercadoLivreAccount>,
    { refreshTokens } as unknown as MercadoLivreClient,
    {} as JwtService,
    new Env(),
  );
  return { service, refreshTokens };
}

describe('IntegrationService.accessToken', () => {
  it('usa o token atual enquanto vale', async () => {
    const { service, refreshTokens } = setup(60 * 60 * 1000);
    expect(await service.accessToken()).toBe('antigo');
    expect(refreshTokens).not.toHaveBeenCalled();
  });

  it('renova uma vez só, mesmo com chamadas simultâneas', async () => {
    const { service, refreshTokens } = setup(60 * 1000);
    const tokens = await Promise.all(
      [1, 2, 3].map(() => service.accessToken()),
    );
    expect(tokens).toEqual(['novo', 'novo', 'novo']);
    expect(refreshTokens).toHaveBeenCalledExactlyOnceWith('r1');
  });
});
