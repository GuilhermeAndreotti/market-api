import {
  type CanActivate,
  type ExecutionContext,
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { JwtService } from '@nestjs/jwt';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Admin } from '../admins/admin.entity.js';
import {
  ALLOW_FIRST_ACCESS,
  type AuthenticatedRequest,
  canIntegrate,
  IS_PUBLIC,
  PERMISSION,
  type Permission,
} from './auth.decorators.js';

@Injectable()
export class AuthGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly jwt: JwtService,
    @InjectRepository(Admin) private readonly admins: Repository<Admin>,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    if (this.metadata<boolean>(IS_PUBLIC, context)) return true;

    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    // Lido do banco a cada requisição: remover alguém ou tirar uma permissão
    // vale na hora, sem esperar o token vencer.
    const admin = await this.findAdmin(request.headers.authorization);
    request.admin = admin;

    if (
      admin.firstAccess &&
      !this.metadata<boolean>(ALLOW_FIRST_ACCESS, context)
    ) {
      throw new ForbiddenException(
        'Troque a senha provisória antes de continuar.',
      );
    }

    const permission = this.metadata<Permission>(PERMISSION, context);
    if (permission === 'master' && !admin.isMaster) {
      throw new ForbiddenException(
        'Somente o administrador principal pode fazer isso.',
      );
    }
    if (permission === 'integrate' && !canIntegrate(admin)) {
      throw new ForbiddenException(
        'Você não tem permissão para usar o Mercado Livre. Peça ao administrador principal.',
      );
    }
    return true;
  }

  private async findAdmin(authorization?: string): Promise<Admin> {
    const [scheme, token] = authorization?.split(' ') ?? [];
    if (scheme !== 'Bearer' || !token) throw new UnauthorizedException();
    const payload = await this.jwt
      .verifyAsync<{ sub: string; use?: string }>(token)
      .catch(() => null);
    const admin =
      payload?.use === 'session' &&
      (await this.admins.findOneBy({ id: payload.sub }));
    if (!admin) {
      throw new UnauthorizedException('Sessão expirada. Entre novamente.');
    }
    return admin;
  }

  private metadata<T>(key: string, context: ExecutionContext): T | undefined {
    return this.reflector.getAllAndOverride<T>(key, [
      context.getHandler(),
      context.getClass(),
    ]);
  }
}
