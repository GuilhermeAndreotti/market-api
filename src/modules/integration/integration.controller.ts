import { Body, Controller, Delete, Get, HttpCode, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { IsNotEmpty, IsString } from 'class-validator';
import type { Admin } from '../admins/admin.entity.js';
import { CurrentAdmin, Requires } from '../auth/auth.decorators.js';
import { IntegrationService } from './integration.service.js';

export class ConnectDto {
  @IsString()
  @IsNotEmpty()
  code: string;

  @IsString()
  @IsNotEmpty()
  state: string;
}

@Controller('integration')
@ApiTags('Integração')
@ApiBearerAuth()
export class IntegrationController {
  constructor(private readonly integration: IntegrationService) {}

  @Get()
  @ApiOperation({ summary: 'Situação da conta do Mercado Livre' })
  status() {
    return this.integration.status();
  }

  @Post('authorize')
  @HttpCode(200)
  @Requires('master')
  @ApiOperation({ summary: 'Endereço para autorizar o acesso à conta' })
  authorize(@CurrentAdmin() admin: Admin) {
    return this.integration.authorizationUrl(admin.id);
  }

  @Post('connect')
  @HttpCode(200)
  @Requires('master')
  @ApiOperation({ summary: 'Conclui a conexão com o código recebido' })
  connect(@CurrentAdmin() admin: Admin, @Body() dto: ConnectDto) {
    return this.integration.connect(admin.id, dto.code, dto.state);
  }

  @Delete()
  @HttpCode(204)
  @Requires('master')
  @ApiOperation({ summary: 'Desconecta a conta' })
  disconnect() {
    return this.integration.disconnect();
  }
}
