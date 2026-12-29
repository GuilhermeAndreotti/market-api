import type { NestExpressApplication } from '@nestjs/platform-express';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { DataSource } from 'typeorm';
import { AppModule } from '../src/app.module.js';
import { setupApp } from '../src/app.setup.js';
import dataSource from '../src/database/data-source.js';

const JPEG = Buffer.concat([Buffer.from([0xff, 0xd8, 0xff]), Buffer.alloc(64)]);

const VEHICLE = {
  brand: 'Fiat',
  model: 'Argo',
  trim: 'Drive 1.0',
  year: 2022,
  licensePlate: 'abc-1d23',
  color: 'Vermelho',
  condition: 'Usado',
  price: 64900,
  kilometers: 38000,
  doors: 4,
  fuelType: 'Gasolina e álcool',
  transmission: 'Manual',
  features: ['airConditioning', 'usb'],
  images: ['https://fotos.test/1.jpg', 'https://fotos.test/2.jpg'],
};

const LISTING = {
  title: 'Fiat Argo Drive 2022',
  price: 63900,
  description: 'Único dono.',
  contactSchedule: 'Das 9h às 18h',
};

describe('Market API', () => {
  let app: NestExpressApplication;
  let master: string;
  let seller: string;

  const api = (
    method: 'get' | 'post' | 'put' | 'patch' | 'delete',
    path: string,
    token?: string,
  ) => {
    const call = request(app.getHttpServer())[method](`/api${path}`);
    return token ? call.set('Authorization', `Bearer ${token}`) : call;
  };

  const login = async (user: string, password: string) => {
    const { body } = await api('post', '/auth/login')
      .send({ login: user, password })
      .expect(200);
    return body;
  };

  /** Cadastra alguém da equipe e já troca a senha provisória. */
  const newAdmin = async (email: string, canIntegrate: boolean) => {
    const { body } = await api('post', '/admins', master)
      .send({ login: email, name: 'Ana', phone: '11 5555-0101', canIntegrate })
      .expect(201);
    const session = await login(email, body.temporaryPassword);
    await api('post', '/auth/password', session.token)
      .send({
        currentPassword: body.temporaryPassword,
        newPassword: 'senha-da-ana',
      })
      .expect(204);
    return { id: body.admin.id as string, token: session.token as string };
  };

  const newVehicle = async (data: object = {}) => {
    const { body } = await api('post', '/vehicles', master)
      .send({ ...VEHICLE, ...data })
      .expect(201);
    return body;
  };

  beforeAll(async () => {
    await dataSource.initialize();
    await dataSource.runMigrations();
    await dataSource.destroy();

    const module = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();
    app = module.createNestApplication<NestExpressApplication>({
      logger: ['error'],
    });
    setupApp(app);
    await app.init();
  });

  afterAll(() => app?.close());

  describe('acesso', () => {
    it('obriga o administrador principal a trocar a senha padrão', async () => {
      const session = await login('master', 'master');
      expect(session.admin.firstAccess).toBe(true);
      expect(JSON.stringify(session.admin)).not.toContain('$2');

      await api('get', '/vehicles', session.token).expect(403);
      await api('post', '/auth/password', session.token)
        .send({ currentPassword: 'errada', newPassword: 'nova-senha-1' })
        .expect(400);
      await api('post', '/auth/password', session.token)
        .send({ currentPassword: 'master', newPassword: 'nova-senha-1' })
        .expect(204);
      master = (await login('MASTER', 'nova-senha-1')).token;
      await api('get', '/vehicles', master).expect(200);
    });

    it('recusa requisição sem token, com token inválido ou senha errada', async () => {
      await api('get', '/vehicles').expect(401);
      await api('get', '/vehicles', 'abc').expect(401);
      await api('post', '/auth/login')
        .send({ login: 'master', password: 'master' })
        .expect(401);
    });

    it('limita a equipe pelo papel e corta o acesso na hora', async () => {
      const ana = await newAdmin('ana@market.test', false);
      seller = (await newAdmin('bia@market.test', true)).token;
      await api('get', '/admins', ana.token).expect(403);
      await api('get', '/questions', ana.token).expect(403);
      await api('post', '/integration/authorize', seller).expect(403);

      const { body } = await api('get', '/admins', master).expect(200);
      expect(body).toHaveLength(2);
      await api('delete', `/admins/${ana.id}`, master).expect(204);
      await api('get', '/vehicles', ana.token).expect(401);
    });

    it('não deixa cadastrar o mesmo e-mail nem excluir o principal', async () => {
      await api('post', '/admins', master)
        .send({
          login: 'BIA@market.test',
          name: 'Bia',
          phone: '1',
          canIntegrate: true,
        })
        .expect(409);
      const me = await api('get', '/auth/me', master).expect(200);
      await api('delete', `/admins/${me.body.id}`, master).expect(404);
    });
  });

  describe('veículos', () => {
    it('cadastra, normaliza a placa e edita sem perder o resto', async () => {
      const vehicle = await newVehicle();
      expect(vehicle).toMatchObject({
        licensePlate: 'ABC1D23',
        status: 'stock',
        price: 64900,
        missingToPublish: [],
      });
      const { body } = await api('patch', `/vehicles/${vehicle.id}`, master)
        .send({ features: ['usb'], trim: null })
        .expect(200);
      expect(body).toMatchObject({
        features: ['usb'],
        trim: null,
        kilometers: 38000,
        missingToPublish: ['versão'],
      });
      await api('delete', `/vehicles/${vehicle.id}`, master).expect(204);
      await api('get', `/vehicles/${vehicle.id}`, master).expect(404);
    });

    it('valida os dados', async () => {
      const { body } = await api('post', '/vehicles', master)
        .send({ ...VEHICLE, year: 1800, licensePlate: '123', soldAt: 'x' })
        .expect(400);
      expect(body.message).toHaveLength(3);
      await api('post', '/vehicles', master)
        .send({ ...VEHICLE, images: ['/uploads/../.env'] })
        .expect(400);
    });

    it('filtra, busca e conta', async () => {
      const argo = await newVehicle();
      const onix = await newVehicle({ model: 'Onix', price: 50000 });
      await api('post', `/vehicles/${argo.id}/sale`, master).expect(200);

      const { body } = await api(
        'get',
        '/vehicles?search=onix verm&status=stock',
        master,
      ).expect(200);
      expect(body.items.map((v: { id: string }) => v.id)).toEqual([onix.id]);

      const all = await api('get', '/vehicles', master).expect(200);
      expect(all.body.counts).toEqual({
        all: 2,
        stock: 1,
        advertised: 0,
        sold: 1,
      });
      const percent = await api('get', '/vehicles?search=%25', master);
      expect(percent.body.total).toBe(0);

      const dashboard = await api('get', '/dashboard', master).expect(200);
      expect(dashboard.body).toMatchObject({
        stockValue: 50000,
        soldThisMonth: 1,
        soldValueThisMonth: 64900,
      });

      await api('delete', `/vehicles/${argo.id}/sale`, master).expect(200);
      await api('delete', `/vehicles/${argo.id}`, master).expect(204);
      await api('delete', `/vehicles/${onix.id}`, master).expect(204);
    });

    it('guarda fotos e recusa o que não é imagem', async () => {
      await api('post', '/uploads', master)
        .attach('file', Buffer.from('<script>'), 'foto.jpg')
        .expect(400);
      const { body } = await api('post', '/uploads', master)
        .attach('file', JPEG, 'foto.exe')
        .expect(201);
      const vehicle = await newVehicle({ images: [body.url] });
      await request(app.getHttpServer()).get(body.url).expect(200);
      await api('delete', `/vehicles/${vehicle.id}`, master).expect(204);
      await request(app.getHttpServer()).get(body.url).expect(404);
    });
  });

  describe('anúncios', () => {
    it('só publica com a conta conectada, e o state precisa ser da sessão', async () => {
      const vehicle = await newVehicle();
      await api('put', `/vehicles/${vehicle.id}/listing`, seller)
        .send(LISTING)
        .expect(200);
      await api(
        'post',
        `/vehicles/${vehicle.id}/listing/publish`,
        seller,
      ).expect(409);

      await api('post', '/integration/connect', master)
        .send({ code: 'MOCK-CODE', state: 'forjado' })
        .expect(400);
      const { body } = await api('post', '/integration/authorize', master);
      const query = new URL(body.url).searchParams;
      await api('post', '/integration/connect', master)
        .send({ code: query.get('code'), state: query.get('state') })
        .expect(200);
      // O state não serve como token de sessão.
      await api('get', '/vehicles', query.get('state')!).expect(401);
      await api('delete', `/vehicles/${vehicle.id}`, master).expect(204);
    });

    it('publica uma vez só, responde perguntas e encerra ao vender', async () => {
      const vehicle = await newVehicle();
      const other = await newVehicle({ model: 'Mobi' });
      const incomplete = await newVehicle({ images: [] });
      for (const { id } of [vehicle, other, incomplete]) {
        await api('put', `/vehicles/${id}/listing`, seller)
          .send(LISTING)
          .expect(200);
      }
      const publish = (id: string) =>
        api('post', `/vehicles/${id}/listing/publish`, seller);

      await publish(incomplete.id).expect(422);
      const statuses = await Promise.all([
        publish(vehicle.id).then((r) => r.status),
        publish(vehicle.id).then((r) => r.status),
      ]);
      expect(statuses.sort()).toEqual([200, 409]);
      await publish(other.id).expect(409); // limite de 1 anúncio

      const { body } = await api('get', `/vehicles/${vehicle.id}`, master);
      expect(body).toMatchObject({ status: 'advertised', price: 63900 });
      expect(body.listing.itemId).toMatch(/^MOCK\d+$/);

      await api('post', '/questions/999/answer', seller)
        .send({ text: 'Oi' })
        .expect(404);
      const questions = await api('get', '/questions', seller).expect(200);
      const open = questions.body.find((q: any) => !q.answered);
      if (open) {
        await api('post', `/questions/${open.id}/answer`, seller)
          .send({ text: 'Sim!' })
          .expect(204);
        const after = await api('get', '/questions', seller);
        expect(after.body.find((q: any) => q.id === open.id)).toMatchObject({
          answered: true,
          answer: { text: 'Sim!' },
        });
      }

      const sold = await api('post', `/vehicles/${vehicle.id}/sale`, seller);
      expect(sold.body).toMatchObject({
        status: 'sold',
        listing: { status: 'closed', itemId: null },
      });
    });
  });

  it('desfaz e refaz as migrations com dados', async () => {
    const db = app.get(DataSource);
    const before = await db.query('SELECT * FROM vehicles ORDER BY vehicle_id');
    const listings = await db.query(
      'SELECT title, item_id FROM listings ORDER BY vehicle_id',
    );
    await db.undoLastMigration();
    const [{ has_usb: usb }] = await db.query('SELECT has_usb FROM vehicles');
    expect(usb).toBe('true');
    await db.runMigrations();
    const after = await db.query('SELECT * FROM vehicles ORDER BY vehicle_id');
    const relevant = ({
      sold_at: _s,
      created_at: _c,
      updated_at: _u,
      ...row
    }: Record<string, unknown>) => ({
      ...row,
      features: (row.features as string[]).toSorted(),
    });
    expect(after.map(relevant)).toEqual(before.map(relevant));
    expect(
      await db.query('SELECT title, item_id FROM listings ORDER BY vehicle_id'),
    ).toEqual(listings);
  });
});
