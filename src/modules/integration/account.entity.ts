import { Column, Entity, PrimaryGeneratedColumn } from 'typeorm';

/**
 * Conta do Mercado Livre conectada. Há no máximo uma por driver, para que um
 * token do simulador nunca seja usado na API real.
 */
@Entity('mercado_livre_accounts')
export class MercadoLivreAccount {
  @PrimaryGeneratedColumn('uuid', { name: 'account_id' })
  id: string;

  @Column({ type: 'varchar', length: 10, unique: true })
  driver: string;

  @Column({ name: 'seller_id', type: 'varchar', nullable: true })
  sellerId: string | null;

  @Column({ name: 'access_token', type: 'varchar' })
  accessToken: string;

  @Column({ name: 'refresh_token', type: 'varchar' })
  refreshToken: string;

  @Column({ name: 'expires_at', type: 'timestamptz' })
  expiresAt: Date;

  @Column({
    name: 'connected_at',
    type: 'timestamptz',
    default: () => 'now()',
  })
  connectedAt: Date;
}
