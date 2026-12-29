import {
  Body,
  Controller,
  Get,
  HttpCode,
  Post,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Throttle, ThrottlerGuard } from '@nestjs/throttler';
import type { Admin } from '../admins/admin.entity.js';
import { AllowFirstAccess, CurrentAdmin, Public } from './auth.decorators.js';
import { ChangePasswordDto, LoginDto } from './auth.dto.js';
import { AuthService } from './auth.service.js';

@Controller('auth')
@ApiTags('Autenticação')
@UseGuards(ThrottlerGuard)
export class AuthController {
  constructor(private readonly auth: AuthService) {}

  @Post('login')
  @Public()
  @HttpCode(200)
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  @ApiOperation({ summary: 'Entra e recebe o token da sessão' })
  login(@Body() dto: LoginDto) {
    return this.auth.login(dto);
  }

  @Get('me')
  @AllowFirstAccess()
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Administrador da sessão' })
  me(@CurrentAdmin() admin: Admin) {
    return admin;
  }

  @Post('password')
  @AllowFirstAccess()
  @HttpCode(204)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Troca a própria senha' })
  changePassword(@CurrentAdmin() admin: Admin, @Body() dto: ChangePasswordDto) {
    return this.auth.changePassword(admin.id, dto);
  }
}
