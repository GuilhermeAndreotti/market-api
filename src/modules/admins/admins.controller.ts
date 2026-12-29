import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Requires } from '../auth/auth.decorators.js';
import { CreateAdminDto, UpdateAdminDto } from './admins.dto.js';
import { AdminsService } from './admins.service.js';

@Controller('admins')
@ApiTags('Administradores')
@ApiBearerAuth()
@Requires('master')
export class AdminsController {
  constructor(private readonly admins: AdminsService) {}

  @Get()
  @ApiOperation({ summary: 'Lista a equipe' })
  findAll() {
    return this.admins.findAll();
  }

  @Post()
  @ApiOperation({ summary: 'Cadastra e envia a senha provisória' })
  create(@Body() dto: CreateAdminDto) {
    return this.admins.create(dto);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Altera dados e permissão' })
  update(@Param('id', ParseUUIDPipe) id: string, @Body() dto: UpdateAdminDto) {
    return this.admins.update(id, dto);
  }

  @Delete(':id')
  @HttpCode(204)
  @ApiOperation({ summary: 'Remove o acesso' })
  remove(@Param('id', ParseUUIDPipe) id: string) {
    return this.admins.remove(id);
  }
}
