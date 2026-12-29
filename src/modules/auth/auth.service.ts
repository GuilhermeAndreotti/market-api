import {
  BadRequestException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { InjectRepository } from '@nestjs/typeorm';
import bcrypt from 'bcrypt';
import { Repository } from 'typeorm';
import { Admin } from '../admins/admin.entity.js';
import type { ChangePasswordDto, LoginDto } from './auth.dto.js';

/** Comparado quando o login não existe, para a resposta levar o mesmo tempo. */
const UNKNOWN_LOGIN_HASH = bcrypt.hashSync('unknown-login', 10);

@Injectable()
export class AuthService {
  constructor(
    @InjectRepository(Admin) private readonly admins: Repository<Admin>,
    private readonly jwt: JwtService,
  ) {}

  async login({ login, password }: LoginDto) {
    const admin = await this.withPassword()
      .where('lower(admin.login) = lower(:login)', { login: login.trim() })
      .getOne();
    const matches = await bcrypt.compare(
      password,
      admin?.password ?? UNKNOWN_LOGIN_HASH,
    );
    if (!admin || !matches) {
      throw new UnauthorizedException('Login ou senha incorretos.');
    }
    delete admin.password;
    const token = await this.jwt.signAsync({ sub: admin.id, use: 'session' });
    return { token, admin };
  }

  async changePassword(
    adminId: string,
    { currentPassword, newPassword }: ChangePasswordDto,
  ): Promise<void> {
    const admin = await this.withPassword()
      .where('admin.id = :adminId', { adminId })
      .getOneOrFail();
    if (!(await bcrypt.compare(currentPassword, admin.password ?? ''))) {
      throw new BadRequestException('A senha atual não confere.');
    }
    if (currentPassword === newPassword) {
      throw new BadRequestException('A nova senha precisa ser diferente.');
    }
    await this.admins.update(adminId, {
      password: await bcrypt.hash(newPassword, 10),
      firstAccess: false,
    });
  }

  private withPassword() {
    return this.admins.createQueryBuilder('admin').addSelect('admin.password');
  }
}
