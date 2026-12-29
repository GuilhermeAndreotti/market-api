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
  Put,
  Query,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import type { Admin } from '../admins/admin.entity.js';
import { CurrentAdmin, Requires } from '../auth/auth.decorators.js';
import { SaveListingDto } from '../listings/listings.dto.js';
import { ListingsService } from '../listings/listings.service.js';
import { catalog } from './vehicle.catalog.js';
import {
  CreateVehicleDto,
  ListVehiclesDto,
  UpdateVehicleDto,
} from './vehicles.dto.js';
import { VehiclesService } from './vehicles.service.js';

@Controller('vehicles')
@ApiTags('Veículos')
@ApiBearerAuth()
export class VehiclesController {
  constructor(
    private readonly vehicles: VehiclesService,
    private readonly listings: ListingsService,
  ) {}

  @Get()
  @ApiOperation({ summary: 'Lista com filtro, busca, ordem e contagem' })
  list(@Query() query: ListVehiclesDto) {
    return this.vehicles.list(query);
  }

  @Get('catalog')
  @ApiOperation({ summary: 'Opções dos campos e opcionais do cadastro' })
  catalog() {
    return catalog;
  }

  @Get(':id')
  @ApiOperation({ summary: 'Veículo com o anúncio' })
  findOne(@Param('id', ParseUUIDPipe) id: string) {
    return this.vehicles.findOne(id);
  }

  @Post()
  @ApiOperation({ summary: 'Cadastra um veículo' })
  create(@Body() dto: CreateVehicleDto) {
    return this.vehicles.create(dto);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Edita o veículo e o anúncio no ar, se houver' })
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateVehicleDto,
    @CurrentAdmin() admin: Admin,
  ) {
    return this.vehicles.update(id, dto, admin);
  }

  @Delete(':id')
  @HttpCode(204)
  @ApiOperation({ summary: 'Exclui o veículo e encerra o anúncio' })
  remove(@Param('id', ParseUUIDPipe) id: string, @CurrentAdmin() admin: Admin) {
    return this.vehicles.remove(id, admin);
  }

  @Post(':id/sale')
  @HttpCode(200)
  @ApiOperation({ summary: 'Marca como vendido e encerra o anúncio' })
  sell(@Param('id', ParseUUIDPipe) id: string, @CurrentAdmin() admin: Admin) {
    return this.vehicles.sell(id, admin);
  }

  @Delete(':id/sale')
  @ApiOperation({ summary: 'Desfaz a venda' })
  undoSale(@Param('id', ParseUUIDPipe) id: string) {
    return this.vehicles.undoSale(id);
  }

  @Put(':id/listing')
  @Requires('integrate')
  @ApiOperation({ summary: 'Salva os dados do anúncio' })
  async saveListing(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: SaveListingDto,
  ) {
    await this.listings.save(id, dto);
    return this.vehicles.findOne(id);
  }

  @Post(':id/listing/publish')
  @HttpCode(200)
  @Requires('integrate')
  @ApiOperation({ summary: 'Publica no Mercado Livre' })
  async publish(@Param('id', ParseUUIDPipe) id: string) {
    await this.listings.publish(id);
    return this.vehicles.findOne(id);
  }

  @Post(':id/listing/close')
  @HttpCode(200)
  @Requires('integrate')
  @ApiOperation({ summary: 'Encerra o anúncio e mantém o veículo' })
  async close(@Param('id', ParseUUIDPipe) id: string) {
    await this.listings.close(id);
    return this.vehicles.findOne(id);
  }
}
