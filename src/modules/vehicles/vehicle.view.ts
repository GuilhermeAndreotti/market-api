import { missingToPublish } from '../listings/listing.mapper.js';
import type { Vehicle } from './vehicle.entity.js';
import type { VehicleStatus } from './vehicles.dto.js';

export function statusOf(vehicle: Vehicle): VehicleStatus {
  if (vehicle.soldAt) return 'sold';
  return vehicle.listing?.status === 'active' ? 'advertised' : 'stock';
}

/** Veículo como a API o devolve. */
export function toVehicleView(vehicle: Vehicle) {
  return {
    ...vehicle,
    listing: vehicle.listing ?? null,
    status: statusOf(vehicle),
    missingToPublish: missingToPublish(vehicle),
  };
}
