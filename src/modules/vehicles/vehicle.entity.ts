import {
  Column,
  CreateDateColumn,
  Entity,
  OneToOne,
  PrimaryGeneratedColumn,
  type Relation,
  UpdateDateColumn,
} from 'typeorm';
import { Listing } from '../listings/listing.entity.js';

/** O Postgres devolve numeric como texto para não perder precisão. */
const numeric = {
  to: (value: number | null) => value,
  from: (value: string | null) => (value === null ? null : Number(value)),
};

@Entity('vehicles')
export class Vehicle {
  @PrimaryGeneratedColumn('uuid', { name: 'vehicle_id' })
  id: string;

  @Column({ type: 'varchar' })
  brand: string;

  @Column({ type: 'varchar' })
  model: string;

  @Column({ type: 'varchar', nullable: true })
  trim: string | null;

  @Column({ name: 'vehicle_year', type: 'int', nullable: true })
  year: number | null;

  @Column({ name: 'license_plate', type: 'varchar', nullable: true })
  licensePlate: string | null;

  @Column({ type: 'varchar', nullable: true })
  color: string | null;

  @Column({ name: 'vehicle_body_type', type: 'varchar', nullable: true })
  bodyType: string | null;

  @Column({ name: 'item_condition', type: 'varchar', nullable: true })
  condition: string | null;

  @Column({ name: 'single_owner', type: 'boolean', default: false })
  singleOwner: boolean;

  @Column({
    type: 'numeric',
    precision: 12,
    scale: 2,
    nullable: true,
    transformer: numeric,
  })
  price: number | null;

  @Column({ type: 'int', nullable: true })
  kilometers: number | null;

  @Column({ name: 'door_quantity', type: 'int', nullable: true })
  doors: number | null;

  @Column({ name: 'passenger_capacity', type: 'int', nullable: true })
  passengers: number | null;

  @Column({ name: 'fuel_type', type: 'varchar', nullable: true })
  fuelType: string | null;

  /** Litros. */
  @Column({ name: 'fuel_capacity', type: 'int', nullable: true })
  fuelCapacity: number | null;

  @Column({ type: 'varchar', nullable: true })
  steering: string | null;

  @Column({ type: 'varchar', nullable: true })
  transmission: string | null;

  @Column({ name: 'traction_control', type: 'varchar', nullable: true })
  traction: string | null;

  @Column({ name: 'gear_number', type: 'int', nullable: true })
  gears: number | null;

  @Column({ name: 'valves_per_cylinder', type: 'int', nullable: true })
  valvesPerCylinder: number | null;

  /** Medidas em milímetros. */
  @Column({ type: 'int', nullable: true })
  height: number | null;

  @Column({ type: 'int', nullable: true })
  width: number | null;

  @Column({ type: 'int', nullable: true })
  length: number | null;

  @Column({ name: 'distance_between_axes', type: 'int', nullable: true })
  wheelbase: number | null;

  /** Chaves de FEATURES, em vehicle.catalog.ts. */
  @Column({ type: 'text', array: true, default: [] })
  features: string[];

  /** URLs absolutas (Firebase) ou caminhos /uploads/... (armazenamento local). */
  @Column({ type: 'text', array: true, default: [] })
  images: string[];

  @Column({ name: 'sold_at', type: 'timestamptz', nullable: true })
  soldAt: Date | null;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' })
  updatedAt: Date;

  @OneToOne(() => Listing, (listing) => listing.vehicle)
  listing: Relation<Listing> | null;
}
