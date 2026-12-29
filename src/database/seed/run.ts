import { readFile } from 'node:fs/promises';
import bcrypt from 'bcrypt';
import { loadEnv } from '../../config/env.js';
import { Admin } from '../../modules/admins/admin.entity.js';
import { temporaryPassword } from '../../modules/admins/admins.service.js';
import { MercadoLivreAccount } from '../../modules/integration/account.entity.js';
import { Listing } from '../../modules/listings/listing.entity.js';
import { UploadsService } from '../../modules/uploads/uploads.service.js';
import { Vehicle } from '../../modules/vehicles/vehicle.entity.js';
import dataSource from '../data-source.js';
import { DEMO_TEAM, DEMO_VEHICLES } from './data.js';

const HOUR = 60 * 60 * 1000;
const daysAgo = (days: number) => new Date(Date.now() - days * 24 * HOUR);

/** Preenche um banco vazio com dados fictícios, já com anúncios simulados. */
async function seed(): Promise<void> {
  const env = loadEnv();
  if (env.MERCADO_LIVRE_DRIVER !== 'mock') {
    throw new Error(
      'O seed cria anúncios simulados: use MERCADO_LIVRE_DRIVER=mock.',
    );
  }
  await dataSource.initialize();
  if (await dataSource.manager.exists(Vehicle)) {
    throw new Error(
      'Já existem veículos no banco. O seed só roda em banco vazio.',
    );
  }

  const uploads = new UploadsService(env);
  await dataSource.transaction(async (manager) => {
    for (const demo of DEMO_VEHICLES) {
      const images: string[] = [];
      for (const photo of demo.photos) {
        const { url } = await uploads.save(
          await readFile(`seed/photos/${photo}`),
        );
        images.push(url);
      }
      const { id } = await manager.save(
        manager.create(Vehicle, {
          ...demo.data,
          images,
          createdAt: daysAgo(demo.age),
          soldAt:
            demo.soldDaysAgo === undefined ? null : daysAgo(demo.soldDaysAgo),
        }),
      );
      if (!demo.itemId) continue;
      const { brand, model, trim, year } = demo.data;
      await manager.save(
        manager.create(Listing, {
          vehicleId: id,
          title: `${brand} ${model} ${trim} ${year}`.slice(0, 60),
          description: demo.description,
          contactSchedule: 'Segunda a sábado, das 9h às 18h',
          status: 'active',
          itemId: demo.itemId,
          publishedAt: daysAgo(demo.age - 1),
        }),
      );
    }

    for (const person of DEMO_TEAM) {
      const password = await bcrypt.hash(temporaryPassword(), 10);
      await manager.save(
        manager.create(Admin, { ...person, password, firstAccess: true }),
      );
    }

    await manager.upsert(
      MercadoLivreAccount,
      {
        driver: 'mock',
        sellerId: 'Conta simulada',
        accessToken: 'mock-access-token',
        refreshToken: 'mock-refresh-token',
        expiresAt: new Date(Date.now() + 6 * HOUR),
      },
      ['driver'],
    );
  });
  console.log(`${DEMO_VEHICLES.length} veículos de demonstração criados.`);
}

try {
  await seed();
} catch (error) {
  console.error((error as Error).message);
  process.exitCode = 1;
} finally {
  if (dataSource.isInitialized) await dataSource.destroy();
}
