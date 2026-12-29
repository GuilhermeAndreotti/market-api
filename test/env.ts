/** Banco próprio e simulador: os testes nunca usam o .env de quem os roda. */
Object.assign(process.env, {
  TYPEORM_HOST: process.env.TEST_DB_HOST ?? 'localhost',
  TYPEORM_PORT: process.env.TEST_DB_PORT ?? '5436',
  TYPEORM_USERNAME: process.env.TEST_DB_USERNAME ?? 'market',
  TYPEORM_PASSWORD: process.env.TEST_DB_PASSWORD ?? 'market',
  TYPEORM_DATABASE: 'market_test',
  JWT_SECRET: 'segredo-usado-somente-nos-testes-e2e',
  MERCADO_LIVRE_DRIVER: 'mock',
  MERCADO_LIVRE_MAX_LISTINGS: '1',
  UPLOADS_DIR: 'node_modules/.tmp/uploads-test',
  SEND_IN_BLUE_KEY: '',
  SEND_IN_BLUE_SENDER: '',
  FRONT_END_URL: '',
  REDIRECT_URI: '',
});
