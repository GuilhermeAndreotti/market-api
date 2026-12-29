import './env.js';
import { Client } from 'pg';

/** Recria o banco de testes, vazio. As migrations rodam no próprio teste. */
export default async function setup(): Promise<void> {
  const client = new Client({
    host: process.env.TYPEORM_HOST,
    port: Number(process.env.TYPEORM_PORT),
    user: process.env.TYPEORM_USERNAME,
    password: process.env.TYPEORM_PASSWORD,
    database: 'postgres',
  });
  await client.connect();
  await client.query('DROP DATABASE IF EXISTS market_test WITH (FORCE)');
  await client.query('CREATE DATABASE market_test');
  await client.end();
}
