import { Column, Entity, PrimaryGeneratedColumn } from 'typeorm';

@Entity('admin')
export class Admin {
  @PrimaryGeneratedColumn('uuid', { name: 'admin_id' })
  id: string;

  @Column({ type: 'varchar', nullable: true })
  login: string;

  /** Hash bcrypt. Fora das consultas, a menos que seja pedido. */
  @Column({ type: 'varchar', nullable: true, select: false })
  password?: string;

  @Column({ type: 'varchar', nullable: true })
  name: string;

  @Column({ type: 'varchar', nullable: true })
  phone: string;

  @Column({ name: 'is_master', type: 'boolean', default: false })
  isMaster: boolean;

  /** Pode publicar, editar e encerrar anúncios e responder perguntas. */
  @Column({ name: 'can_integrate', type: 'boolean', default: false })
  canIntegrate: boolean;

  /** Ainda usa a senha provisória e precisa trocá-la. */
  @Column({ name: 'first_access', type: 'boolean', default: false })
  firstAccess: boolean;
}
