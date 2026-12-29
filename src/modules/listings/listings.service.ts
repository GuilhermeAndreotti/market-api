import {
  ConflictException,
  Injectable,
  NotFoundException,
  UnprocessableEntityException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Env } from '../../config/env.js';
import {
  MercadoLivreClient,
  MercadoLivreError,
} from '../integration/client/mercado-livre.client.js';
import { IntegrationService } from '../integration/integration.service.js';
import { Vehicle } from '../vehicles/vehicle.entity.js';
import { Listing } from './listing.entity.js';
import { missingToPublish, toItemUpdate, toNewItem } from './listing.mapper.js';
import type { SaveListingDto } from './listings.dto.js';

@Injectable()
export class ListingsService {
  /**
   * Publicar é ler, chamar o Mercado Livre e gravar: dois cliques seguidos
   * criariam dois anúncios. Também garante a contagem do limite de anúncios.
   */
  private publishing = false;

  constructor(
    @InjectRepository(Listing) private readonly listings: Repository<Listing>,
    @InjectRepository(Vehicle) private readonly vehicles: Repository<Vehicle>,
    private readonly client: MercadoLivreClient,
    private readonly integration: IntegrationService,
    private readonly env: Env,
  ) {}

  /** Salva o anúncio e, se ele já estiver no ar, atualiza o Mercado Livre. */
  async save(vehicleId: string, dto: SaveListingDto): Promise<void> {
    const vehicle = await this.findVehicle(vehicleId);
    if (vehicle.soldAt) {
      throw new ConflictException('Este veículo já foi vendido.');
    }
    const { price, ...content } = dto;
    await this.listings.manager.transaction(async (manager) => {
      await manager.update(Vehicle, vehicleId, { price });
      await manager.upsert(Listing, { vehicleId, ...content }, ['vehicleId']);
    });
    await this.sync(vehicleId);
  }

  async publish(vehicleId: string): Promise<void> {
    if (this.publishing) {
      throw new ConflictException(
        'Outra publicação está em andamento. Aguarde alguns segundos.',
      );
    }
    this.publishing = true;
    try {
      await this.createItem(await this.findVehicle(vehicleId));
    } finally {
      this.publishing = false;
    }
  }

  /** Encerra o anúncio. O texto continua salvo para uma nova publicação. */
  async close(vehicleId: string): Promise<void> {
    const { listing } = await this.findVehicle(vehicleId);
    if (listing?.status !== 'active' || !listing.itemId) return;
    // Primeiro o Mercado Livre: se falhar, o sistema segue mostrando no ar.
    await this.client.closeItem(
      await this.integration.accessToken(),
      listing.itemId,
    );
    await this.listings.update(listing.id, {
      status: 'closed',
      itemId: null,
      permalink: null,
      lastError: null,
    });
  }

  /**
   * Leva as mudanças do veículo ao anúncio no ar. Uma falha não desfaz o que foi
   * salvo aqui: fica em `lastError`, para a tela avisar e permitir repetir.
   */
  async sync(vehicleId: string): Promise<void> {
    const vehicle = await this.findVehicle(vehicleId);
    const { listing } = vehicle;
    if (listing?.status !== 'active' || !listing.itemId) return;
    let lastError: string | null = null;
    try {
      const token = await this.integration.accessToken();
      await this.client.updateItem(
        token,
        listing.itemId,
        toItemUpdate(vehicle, listing, this.mapperOptions),
      );
      await this.client.updateDescription(
        token,
        listing.itemId,
        listing.description,
      );
    } catch (error) {
      lastError = (error as Error).message;
    }
    await this.listings.update(listing.id, { lastError });
  }

  private async createItem(vehicle: Vehicle): Promise<void> {
    const { listing } = vehicle;
    if (vehicle.soldAt) {
      throw new ConflictException('Este veículo já foi vendido.');
    }
    if (listing?.status === 'active') {
      throw new ConflictException('Este veículo já está anunciado.');
    }
    if (!listing || !vehicle.price) {
      throw new UnprocessableEntityException(
        'Preencha os dados do anúncio antes de publicar.',
      );
    }
    const missing = missingToPublish(vehicle);
    if (missing.length) {
      throw new UnprocessableEntityException(
        `Complete o cadastro antes de publicar. Falta: ${missing.join(', ')}.`,
      );
    }
    await this.assertBelowLimit();

    const token = await this.integration.accessToken();
    const item = await this.client.createItem(
      token,
      toNewItem(vehicle, listing, this.mapperOptions),
    );
    // Gravado antes da descrição: se ela falhar, o anúncio já existe e não pode
    // ficar órfão no Mercado Livre.
    await this.listings.update(listing.id, {
      status: 'active',
      itemId: item.id,
      permalink: item.permalink,
      publishedAt: new Date(),
      lastError: null,
    });
    try {
      await this.client.createDescription(token, item.id, listing.description);
    } catch (error) {
      if (!(error instanceof MercadoLivreError)) throw error;
      await this.listings.update(listing.id, {
        lastError: `Anúncio publicado, mas sem a descrição: ${error.message}`,
      });
    }
  }

  private async assertBelowLimit(): Promise<void> {
    const max = this.env.MERCADO_LIVRE_MAX_LISTINGS;
    if (max === 0) return;
    if ((await this.listings.countBy({ status: 'active' })) >= max) {
      throw new ConflictException(
        `O limite é de ${max} anúncio(s) no ar. Encerre um anúncio para publicar este.`,
      );
    }
  }

  private async findVehicle(id: string): Promise<Vehicle> {
    const vehicle = await this.vehicles.findOne({
      where: { id },
      relations: { listing: true },
    });
    if (!vehicle) throw new NotFoundException('Veículo não encontrado.');
    return vehicle;
  }

  private get mapperOptions() {
    return {
      cityId: this.env.MERCADO_LIVRE_CITY_ID,
      publicUrl: this.env.API_PUBLIC_URL,
    };
  }
}
