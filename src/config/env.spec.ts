import { loadEnv } from './env.js';

const JWT_SECRET = 'x'.repeat(32);

describe('loadEnv', () => {
  it('converte números e usa o padrão quando o valor está vazio', () => {
    const env = loadEnv({
      JWT_SECRET,
      PORT: '4000',
      MERCADO_LIVRE_MAX_LISTINGS: '0',
      FRONT_END_URL: '',
      REDIRECT_URI: '',
    });
    expect(env.PORT).toBe(4000);
    expect(env.MERCADO_LIVRE_MAX_LISTINGS).toBe(0);
    expect(env.MERCADO_LIVRE_DRIVER).toBe('mock');
    expect(env.redirectUri).toBe(
      'http://localhost:3001/mercado-livre-integration',
    );
  });

  it('exige as credenciais só para a API real', () => {
    expect(() => loadEnv({ JWT_SECRET, MERCADO_LIVRE_DRIVER: 'http' })).toThrow(
      /CLIENT_ID/,
    );
  });

  it('recusa um segredo curto', () => {
    expect(() => loadEnv({ JWT_SECRET: 'curto' })).toThrow(/JWT_SECRET/);
  });
});
