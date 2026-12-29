import {
  Check,
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  OneToOne,
  PrimaryGeneratedColumn,
  type Relation,
  UpdateDateColumn,
} from 'typeorm';
import { Vehicle } from '../vehicles/vehicle.entity.js';

export type ListingStatus = 'draft' | 'active' | 'closed';

/** Anúncio de um veículo. O preço fica no veículo. */
@Check('listings_status_check', `"status" IN ('draft', 'active', 'closed')`)
@Entity('listings')
export class Listing {
  @PrimaryGeneratedColumn('uuid', { name: 'listing_id' })
  id: string;

  @Column({ name: 'vehicle_id', type: 'uuid' })
  vehicleId: string;

  @OneToOne(() => Vehicle, (vehicle) => vehicle.listing, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'vehicle_id' })
  vehicle: Relation<Vehicle>;

  @Column({ type: 'varchar', length: 60 })
  title: string;

  @Column({ type: 'text' })
  description: string;

  @Column({ name: 'contact_schedule', type: 'varchar' })
  contactSchedule: string;

  @Column({ type: 'varchar', length: 10, default: 'draft' })
  status: ListingStatus;

  @Column({ name: 'item_id', type: 'varchar', nullable: true })
  itemId: string | null;

  @Column({ type: 'varchar', nullable: true })
  permalink: string | null;

  /** Última falha ao falar com o Mercado Livre; some no próximo sucesso. */
  @Column({ name: 'last_error', type: 'text', nullable: true })
  lastError: string | null;

  @Column({ name: 'published_at', type: 'timestamptz', nullable: true })
  publishedAt: Date | null;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' })
  updatedAt: Date;
}
