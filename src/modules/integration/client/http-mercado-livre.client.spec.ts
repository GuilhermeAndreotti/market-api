import { createServer, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { Logger } from '@nestjs/common';
import { Env } from '../../../config/env.js';
import { HttpMercadoLivreClient } from './http-mercado-livre.client.js';

/** Servidor local no lugar do Mercado Livre: nada aqui sai da máquina. */
describe('HttpMercadoLivreClient', () => {
  const requests: { method: string; url: string; auth?: string; body: any }[] =
    [];
  let replies: { status: number; body: unknown }[] = [];
  let server: Server;
  let client: HttpMercadoLivreClient;

  beforeAll(async () => {
    Logger.overrideLogger(false);
    server = createServer(async (req, res) => {
      let body = '';
      for await (const chunk of req) body += chunk;
      requests.push({
        method: req.method!,
        url: req.url!,
        auth: req.headers.authorization,
        body: body ? JSON.parse(body) : null,
      });
      const reply = replies.shift() ?? { status: 200, body: {} };
      res.writeHead(reply.status, { 'content-type': 'application/json' });
      res.end(JSON.stringify(reply.body));
    });
    await new Promise<void>((done) => server.listen(0, '127.0.0.1', done));
    const env = Object.assign(new Env(), {
      CLIENT_ID: 'id',
      CLIENT_SECRET: 'segredo',
    });
    const { port } = server.address() as AddressInfo;
    client = new HttpMercadoLivreClient(env, `http://127.0.0.1:${port}`);
  });

  beforeEach(() => {
    requests.length = 0;
    replies = [];
  });

  afterAll(() => server.close());

  it('troca o código pelos tokens', async () => {
    replies = [
      {
        status: 200,
        body: {
          access_token: 'a',
          refresh_token: 'r',
          expires_in: 100,
          user_id: 7,
        },
      },
    ];
    expect(await client.exchangeCode('c')).toEqual({
      accessToken: 'a',
      refreshToken: 'r',
      expiresInSeconds: 100,
      sellerId: '7',
    });
    expect(requests[0]).toMatchObject({
      url: '/oauth/token',
      auth: undefined,
      body: { grant_type: 'authorization_code', code: 'c', client_id: 'id' },
    });
  });

  it('mostra a causa quando o anúncio é recusado', async () => {
    replies = [
      { status: 400, body: { cause: [{ message: 'Título inválido.' }] } },
    ];
    await expect(client.createItem('t', {} as never)).rejects.toMatchObject({
      message: 'Título inválido.',
      status: 400,
    });
  });

  it('encerra e exclui, e aceita anúncio que já não existe', async () => {
    await client.closeItem('t', 'MLB1');
    expect(requests.map((r) => [r.method, r.auth, r.body])).toEqual([
      ['PUT', 'Bearer t', { status: 'closed' }],
      ['PUT', 'Bearer t', { deleted: 'true' }],
    ]);
    replies = [{ status: 404, body: {} }];
    await expect(client.closeItem('t', 'MLB1')).resolves.toBeUndefined();
  });

  it('ordena as perguntas da mais nova para a mais antiga', async () => {
    const question = (id: number, date: string, status: string) => ({
      id,
      text: 'Oi',
      status,
      date_created: date,
      answer: null,
    });
    replies = [
      {
        status: 200,
        body: {
          questions: [
            question(1, '2026-01-01T00:00:00Z', 'ANSWERED'),
            question(2, '2026-02-01T00:00:00Z', 'UNANSWERED'),
          ],
        },
      },
    ];
    const questions = await client.listQuestions('t', 'MLB1');
    expect(questions.map((q) => [q.id, q.answered])).toEqual([
      ['2', false],
      ['1', true],
    ]);
  });
});
