import { randomInt } from 'node:crypto';
import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import bcrypt from 'bcrypt';
import { Repository } from 'typeorm';
import { MailService } from '../mail/mail.service.js';
import { Admin } from './admin.entity.js';
import type { CreateAdminDto, UpdateAdminDto } from './admins.dto.js';

// Sem caracteres que se confundem ao ditar a senha (0/O, 1/l/I).
const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789';

export const temporaryPassword = () =>
  Array.from({ length: 12 }, () => ALPHABET[randomInt(ALPHABET.length)]).join(
    '',
  );

@Injectable()
export class AdminsService {
  constructor(
    @InjectRepository(Admin) private readonly admins: Repository<Admin>,
    private readonly mail: MailService,
  ) {}

  /** O administrador principal não aparece na lista nem pode ser alterado aqui. */
  findAll(): Promise<Admin[]> {
    return this.admins.find({
      where: { isMaster: false },
      order: { name: 'ASC' },
    });
  }

  /**
   * A senha provisória só volta na resposta quando o e-mail não saiu; é a única
   * vez em que ela aparece.
   */
  async create(dto: CreateAdminDto) {
    const login = dto.login.trim().toLowerCase();
    const taken = await this.admins
      .createQueryBuilder('admin')
      .where('lower(admin.login) = :login', { login })
      .getExists();
    if (taken) {
      throw new ConflictException(
        'Já existe um administrador com esse e-mail.',
      );
    }

    const password = temporaryPassword();
    const { id } = await this.admins.save(
      this.admins.create({
        ...dto,
        login,
        password: await bcrypt.hash(password, 10),
        firstAccess: true,
      }),
    );
    const emailSent = await this.mail.sendWelcome({
      login,
      name: dto.name,
      password,
    });
    return {
      admin: await this.admins.findOneByOrFail({ id }),
      emailSent,
      temporaryPassword: emailSent ? null : password,
    };
  }

  async update(id: string, dto: UpdateAdminDto): Promise<Admin> {
    const admin = await this.findEditable(id);
    return this.admins.save(this.admins.merge(admin, dto));
  }

  async remove(id: string): Promise<void> {
    await this.admins.remove(await this.findEditable(id));
  }

  private async findEditable(id: string): Promise<Admin> {
    const admin = await this.admins.findOneBy({ id, isMaster: false });
    if (!admin) throw new NotFoundException('Administrador não encontrado.');
    return admin;
  }
}
