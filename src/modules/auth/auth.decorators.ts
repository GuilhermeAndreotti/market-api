import {
  applyDecorators,
  createParamDecorator,
  type ExecutionContext,
  SetMetadata,
} from '@nestjs/common';
import { ApiForbiddenResponse } from '@nestjs/swagger';
import type { Request } from 'express';
import type { Admin } from '../admins/admin.entity.js';

export type AuthenticatedRequest = Request & { admin: Admin };
export type Permission = 'master' | 'integrate';

export const IS_PUBLIC = 'isPublic';
export const PERMISSION = 'permission';
export const ALLOW_FIRST_ACCESS = 'allowFirstAccess';

/** Rota sem login. Todas as outras exigem token. */
export const Public = () => SetMetadata(IS_PUBLIC, true);

/** Rota liberada para quem ainda não trocou a senha provisória. */
export const AllowFirstAccess = () => SetMetadata(ALLOW_FIRST_ACCESS, true);

/** `master` é só do administrador principal; `integrate`, de quem pode anunciar. */
export const Requires = (permission: Permission) =>
  applyDecorators(
    SetMetadata(PERMISSION, permission),
    ApiForbiddenResponse({ description: 'Sem permissão' }),
  );

export const CurrentAdmin = createParamDecorator(
  (_: unknown, context: ExecutionContext): Admin =>
    context.switchToHttp().getRequest<AuthenticatedRequest>().admin,
);

export const canIntegrate = (admin: Admin) =>
  admin.isMaster || admin.canIntegrate;
