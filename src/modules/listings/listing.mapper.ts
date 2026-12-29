import type {
  ItemAttribute,
  ItemUpdate,
  NewItem,
} from '../integration/client/mercado-livre.client.js';
import { FEATURES } from '../vehicles/vehicle.catalog.js';
import type { Vehicle } from '../vehicles/vehicle.entity.js';
import type { Listing } from './listing.entity.js';

/** Categoria "Carros e Caminhonetes". */
const CATEGORY_ID = 'MLB1744';

export interface MapperOptions {
  cityId: string;
  /** Prefixo das fotos salvas em /uploads. */
  publicUrl: string;
}

/** O que falta para o veículo poder ser anunciado, em textos para o usuário. */
export function missingToPublish(vehicle: Vehicle): string[] {
  const required: [label: string, value: unknown][] = [
    ['marca', vehicle.brand],
    ['modelo', vehicle.model],
    ['ano', vehicle.year],
    ['versão', vehicle.trim],
    ['cor', vehicle.color],
    ['condição', vehicle.condition],
    ['quilometragem', vehicle.kilometers],
    ['combustível', vehicle.fuelType],
    ['câmbio', vehicle.transmission],
    ['portas', vehicle.doors],
    ['ao menos 2 fotos', vehicle.images.length >= 2 || null],
  ];
  return required
    .filter(([, value]) => value === null || value === '')
    .map(([label]) => label);
}

export function toItemUpdate(
  vehicle: Vehicle,
  listing: Listing,
  { publicUrl }: Pick<MapperOptions, 'publicUrl'>,
): ItemUpdate {
  return {
    title: listing.title,
    price: vehicle.price ?? 0,
    pictures: vehicle.images.map((image) => ({
      source: image.startsWith('/') ? `${publicUrl}${image}` : image,
    })),
    attributes: toAttributes(vehicle, listing),
  };
}

export function toNewItem(
  vehicle: Vehicle,
  listing: Listing,
  options: MapperOptions,
): NewItem {
  return {
    ...toItemUpdate(vehicle, listing, options),
    category_id: CATEGORY_ID,
    currency_id: 'BRL',
    listing_type_id: 'free',
    available_quantity: 1,
    channels: ['marketplace'],
    location: { city: { id: options.cityId } },
  };
}

function toAttributes(vehicle: Vehicle, listing: Listing): ItemAttribute[] {
  const specs: [id: string, value: string | number | null, unit?: string][] = [
    ['BRAND', vehicle.brand],
    ['MODEL', vehicle.model],
    ['TRIM', vehicle.trim],
    ['VEHICLE_YEAR', vehicle.year],
    ['VEHICLE_BODY_TYPE', vehicle.bodyType],
    ['ITEM_CONDITION', vehicle.condition],
    ['LICENSE_PLATE', vehicle.licensePlate],
    ['COLOR', vehicle.color],
    ['DOORS', vehicle.doors],
    ['PASSENGER_CAPACITY', vehicle.passengers],
    ['KILOMETERS', vehicle.kilometers, 'km'],
    ['FUEL_TYPE', vehicle.fuelType],
    ['FUEL_CAPACITY', vehicle.fuelCapacity, 'L'],
    ['STEERING', vehicle.steering],
    ['TRANSMISSION', vehicle.transmission],
    ['TRACTION_CONTROL', vehicle.traction],
    ['GEAR_NUMBER', vehicle.gears],
    ['VALVES_PER_CYLINDER', vehicle.valvesPerCylinder],
    ['HEIGHT', vehicle.height, 'mm'],
    ['WIDTH', vehicle.width, 'mm'],
    ['LENGTH', vehicle.length, 'mm'],
    ['DISTANCE_BETWEEN_AXES', vehicle.wheelbase, 'mm'],
    ['CONTACT_SCHEDULE', listing.contactSchedule],
  ];
  const yesOrNo = (value: boolean) => (value ? 'Sim' : 'Não');

  return [
    // Atributo sem valor fica de fora, em vez de ir como "null".
    ...specs
      .filter(([, value]) => value !== null && value !== '')
      .map(([id, value, unit]) => ({
        id,
        value_name: unit ? `${value} ${unit}` : String(value),
      })),
    { id: 'SINGLE_OWNER', value_name: yesOrNo(vehicle.singleOwner) },
    ...FEATURES.map(({ key, mlId }) => ({
      id: mlId,
      value_name: yesOrNo(vehicle.features.includes(key)),
    })),
  ];
}
