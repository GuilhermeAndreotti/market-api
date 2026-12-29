import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Vehicle } from '../vehicles/vehicle.entity.js';
import { VehiclesModule } from '../vehicles/vehicles.module.js';
import { DashboardController } from './dashboard.controller.js';

@Module({
  imports: [TypeOrmModule.forFeature([Vehicle]), VehiclesModule],
  controllers: [DashboardController],
})
export class DashboardModule {}
