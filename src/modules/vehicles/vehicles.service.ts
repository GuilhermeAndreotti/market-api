import {
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, type SelectQueryBuilder } from 'typeorm';
import type { Admin } from '../admins/admin.entity.js';
import { canIntegrate } from '../auth/auth.decorators.js';
import { ListingsService } from '../listings/listings.service.js';
import { UploadsService } from '../uploads/uploads.service.js';
import { Vehicle } from './vehicle.entity.js';
import { toVehicleView } from './vehicle.view.js';
import type {
  CreateVehicleDto,
  ListVehiclesDto,
  UpdateVehicleDto,
  VehicleStatus,
} from './vehicles.dto.js';

const STATUS_FILTER: Record<VehicleStatus, string> = {
  stock: `vehicle.sold_at IS NULL AND listing.status IS DISTINCT FROM 'active'`,
  advertised: `vehicle.sold_at IS NULL AND listing.status = 'active'`,
  sold: 'vehicle.sold_at IS NOT NULL',
};

const SORTS: Record<
  ListVehiclesDto['sort'],
  [column: string, direction: 'ASC' | 'DESC']
> = {
  recent: ['vehicle.createdAt', 'DESC'],
  price_asc: ['vehicle.price', 'ASC'],
  price_desc: ['vehicle.price', 'DESC'],
  kilometers: ['vehicle.kilometers', 'ASC'],
  year: ['vehicle.year', 'DESC'],
};

@Injectable()
export class VehiclesService {
  constructor(
    @InjectRepository(Vehicle) private readonly vehicles: Repository<Vehicle>,
    private readonly listings: ListingsService,
    private readonly uploads: UploadsService,
  ) {}

  async list({ status, search, sort, page, limit }: ListVehiclesDto) {
    const [column, direction] = SORTS[sort];
    const query = this.search(search)
      .orderBy(column, direction, 'NULLS LAST')
      .addOrderBy('vehicle.id')
      .skip((page - 1) * limit)
      .take(limit);
    if (status) query.andWhere(STATUS_FILTER[status]);

    const [[vehicles, total], counts] = await Promise.all([
      query.getManyAndCount(),
      this.countByStatus(search),
    ]);
    return { items: vehicles.map(toVehicleView), total, page, limit, counts };
  }

  async countByStatus(search?: string) {
    const count = (filter: string) =>
      `(COUNT(*) FILTER (WHERE ${filter}))::int`;
    const row = await this.search(search)
      .select('COUNT(*)::int', 'all')
      .addSelect(count(STATUS_FILTER.stock), 'stock')
      .addSelect(count(STATUS_FILTER.advertised), 'advertised')
      .addSelect(count(STATUS_FILTER.sold), 'sold')
      .getRawOne<Record<VehicleStatus | 'all', number>>();
    return row ?? { all: 0, stock: 0, advertised: 0, sold: 0 };
  }

  async findOne(id: string) {
    return toVehicleView(await this.findEntity(id));
  }

  async create(dto: CreateVehicleDto) {
    const { id } = await this.vehicles.save(this.vehicles.create(dto));
    return this.findOne(id);
  }

  /** Um anúncio no ar é atualizado junto, por isso exige a permissão. */
  async update(id: string, dto: UpdateVehicleDto, admin: Admin) {
    const vehicle = await this.findEntity(id);
    this.assertCanChange(vehicle, admin);
    const previousImages = vehicle.images;
    // Atribuição direta: `merge` do TypeORM junta arrays em vez de trocá-los.
    const changes = Object.fromEntries(
      Object.entries(dto).filter(([, value]) => value !== undefined),
    );
    await this.vehicles.save(Object.assign(vehicle, changes));
    await this.listings.sync(id);
    if (dto.images) {
      const kept = new Set(dto.images);
      await this.uploads.remove(previousImages.filter((i) => !kept.has(i)));
    }
    return this.findOne(id);
  }

  async remove(id: string, admin: Admin): Promise<void> {
    const vehicle = await this.findEntity(id);
    this.assertCanChange(vehicle, admin);
    await this.listings.close(id);
    await this.vehicles.delete(id);
    await this.uploads.remove(vehicle.images);
  }

  async sell(id: string, admin: Admin) {
    const vehicle = await this.findEntity(id);
    if (vehicle.soldAt) {
      throw new ConflictException('Este veículo já foi vendido.');
    }
    this.assertCanChange(vehicle, admin);
    await this.listings.close(id);
    await this.vehicles.update(id, { soldAt: new Date() });
    return this.findOne(id);
  }

  async undoSale(id: string) {
    await this.findEntity(id);
    await this.vehicles.update(id, { soldAt: null });
    return this.findOne(id);
  }

  private assertCanChange(vehicle: Vehicle, admin: Admin): void {
    if (vehicle.listing?.status === 'active' && !canIntegrate(admin)) {
      throw new ForbiddenException(
        'Este veículo está anunciado e você não tem permissão para mexer em anúncios.',
      );
    }
  }

  private async findEntity(id: string): Promise<Vehicle> {
    const vehicle = await this.vehicles.findOne({
      where: { id },
      relations: { listing: true },
    });
    if (!vehicle) throw new NotFoundException('Veículo não encontrado.');
    return vehicle;
  }

  /** Cada palavra precisa aparecer em algum campo: "onix prata" acha os dois. */
  private search(search?: string): SelectQueryBuilder<Vehicle> {
    const query = this.vehicles
      .createQueryBuilder('vehicle')
      .leftJoinAndSelect('vehicle.listing', 'listing');
    const words = search?.split(/\s+/).filter(Boolean) ?? [];
    words.forEach((word, index) => {
      query.andWhere(
        `concat_ws(' ', vehicle.brand, vehicle.model, vehicle.trim, vehicle.color,
          vehicle.license_plate, vehicle.vehicle_year) ILIKE :word${index}`,
        { [`word${index}`]: `%${word.replace(/[\\%_]/g, '\\$&')}%` },
      );
    });
    return query;
  }
}
