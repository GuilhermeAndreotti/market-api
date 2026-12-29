import { Controller, Get } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { InjectRepository } from '@nestjs/typeorm';
import { IsNull, Repository } from 'typeorm';
import { Vehicle } from '../vehicles/vehicle.entity.js';
import { VehiclesService } from '../vehicles/vehicles.service.js';

@Controller('dashboard')
@ApiTags('Painel')
@ApiBearerAuth()
export class DashboardController {
  constructor(
    private readonly vehicles: VehiclesService,
    @InjectRepository(Vehicle) private readonly repository: Repository<Vehicle>,
  ) {}

  @Get()
  @ApiOperation({
    summary: 'Números do estoque e veículos parados há mais tempo',
  })
  async summary() {
    const [counts, values, oldest] = await Promise.all([
      this.vehicles.countByStatus(),
      this.values(),
      this.repository.find({
        where: { soldAt: IsNull() },
        order: { createdAt: 'ASC' },
        take: 5,
      }),
    ]);
    return { counts, ...values, oldest };
  }

  private async values() {
    const thisMonth = `sold_at >= date_trunc('month', now() AT TIME ZONE 'America/Sao_Paulo') AT TIME ZONE 'America/Sao_Paulo'`;
    const [row] = await this.repository.query<Record<string, string>[]>(`
      SELECT COALESCE(SUM(price) FILTER (WHERE sold_at IS NULL), 0) AS "stockValue",
        COUNT(*) FILTER (WHERE ${thisMonth}) AS "soldThisMonth",
        COALESCE(SUM(price) FILTER (WHERE ${thisMonth}), 0) AS "soldValueThisMonth",
        COUNT(*) FILTER (WHERE sold_at IS NULL AND price IS NULL) AS "withoutPrice"
      FROM vehicles`);
    return {
      stockValue: Number(row.stockValue),
      soldThisMonth: Number(row.soldThisMonth),
      soldValueThisMonth: Number(row.soldValueThisMonth),
      withoutPrice: Number(row.withoutPrice),
    };
  }
}
