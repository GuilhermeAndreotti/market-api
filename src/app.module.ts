import { Module } from '@nestjs/common';
import { ScheduleModule } from '@nestjs/schedule';
import { ThrottlerModule } from '@nestjs/throttler';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ConfigModule } from './config/config.module.js';
import { dataSourceOptions } from './database/data-source.js';
import { AdminsModule } from './modules/admins/admins.module.js';
import { AuthModule } from './modules/auth/auth.module.js';
import { DashboardModule } from './modules/dashboard/dashboard.module.js';
import { IntegrationModule } from './modules/integration/integration.module.js';
import { ListingsModule } from './modules/listings/listings.module.js';
import { QuestionsModule } from './modules/questions/questions.module.js';
import { UploadsModule } from './modules/uploads/uploads.module.js';
import { VehiclesModule } from './modules/vehicles/vehicles.module.js';

@Module({
  imports: [
    ConfigModule,
    TypeOrmModule.forRoot(dataSourceOptions),
    ScheduleModule.forRoot(),
    ThrottlerModule.forRoot([{ limit: 120, ttl: 60_000 }]),
    AuthModule,
    AdminsModule,
    VehiclesModule,
    ListingsModule,
    QuestionsModule,
    IntegrationModule,
    UploadsModule,
    DashboardModule,
  ],
})
export class AppModule {}
