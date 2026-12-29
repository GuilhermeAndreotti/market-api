import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { IntegrationModule } from '../integration/integration.module.js';
import { Vehicle } from '../vehicles/vehicle.entity.js';
import { Listing } from './listing.entity.js';
import { ListingsService } from './listings.service.js';

@Module({
  imports: [TypeOrmModule.forFeature([Listing, Vehicle]), IntegrationModule],
  providers: [ListingsService],
  exports: [ListingsService],
})
export class ListingsModule {}
