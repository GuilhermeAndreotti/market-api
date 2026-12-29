import { PartialType } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayUnique,
  IsArray,
  IsBoolean,
  IsIn,
  IsInt,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsPositive,
  IsString,
  Matches,
  Max,
  MaxLength,
  Min,
  registerDecorator,
} from 'class-validator';
import { FEATURE_KEYS, OPTIONS } from './vehicle.catalog.js';

/** URL https/http ou arquivo salvo por POST /api/uploads. */
const IMAGE = /^(https?:\/\/\S+|\/uploads\/[\w-]+\.(jpg|png|webp))$/;

const trimmed = Transform(({ value }: { value: unknown }) =>
  typeof value === 'string' ? value.trim() : value,
);

/** Permite cadastrar o carro do próximo ano-modelo. */
const IsModelYear = () => (target: object, propertyName: string) =>
  registerDecorator({
    name: 'isModelYear',
    target: target.constructor,
    propertyName,
    options: { message: 'Informe um ano entre 1900 e o próximo ano-modelo.' },
    validator: {
      validate: (value) =>
        Number.isInteger(value) &&
        value >= 1900 &&
        value <= new Date().getFullYear() + 1,
    },
  });

const oneOf = (options: string[], label: string) =>
  IsIn(options, { message: `${label}: escolha uma das opções.` });

/** Só marca, modelo e ano são obrigatórios; o resto é cobrado ao publicar. */
export class CreateVehicleDto {
  @trimmed
  @IsString()
  @IsNotEmpty({ message: 'Informe a marca.' })
  @MaxLength(30)
  brand: string;

  @trimmed
  @IsString()
  @IsNotEmpty({ message: 'Informe o modelo.' })
  @MaxLength(40)
  model: string;

  @IsModelYear()
  year: number;

  @IsOptional()
  @trimmed
  @IsString()
  @MaxLength(60)
  trim?: string | null;

  @IsOptional()
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string'
      ? value.replace(/[^a-z0-9]/gi, '').toUpperCase() || null
      : value,
  )
  @Matches(/^[A-Z]{3}\d[A-Z0-9]\d{2}$/, {
    message: 'Placa inválida. Use ABC1234 ou ABC1D23.',
  })
  licensePlate?: string | null;

  @IsOptional()
  @trimmed
  @IsString()
  @MaxLength(20)
  color?: string | null;

  @IsOptional()
  @oneOf(OPTIONS.bodyType, 'Carroceria')
  bodyType?: string | null;

  @IsOptional()
  @oneOf(OPTIONS.condition, 'Condição')
  condition?: string | null;

  @IsOptional()
  @IsBoolean()
  singleOwner?: boolean;

  @IsOptional()
  @IsNumber({ maxDecimalPlaces: 2 })
  @IsPositive({ message: 'O preço precisa ser maior que zero.' })
  @Max(99_999_999)
  price?: number | null;

  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(2_000_000)
  kilometers?: number | null;

  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(6)
  doors?: number | null;

  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(60)
  passengers?: number | null;

  @IsOptional()
  @oneOf(OPTIONS.fuelType, 'Combustível')
  fuelType?: string | null;

  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(1000)
  fuelCapacity?: number | null;

  @IsOptional()
  @oneOf(OPTIONS.steering, 'Direção')
  steering?: string | null;

  @IsOptional()
  @oneOf(OPTIONS.transmission, 'Câmbio')
  transmission?: string | null;

  @IsOptional()
  @oneOf(OPTIONS.traction, 'Tração')
  traction?: string | null;

  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(20)
  gears?: number | null;

  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(10)
  valvesPerCylinder?: number | null;

  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(20_000)
  height?: number | null;

  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(20_000)
  width?: number | null;

  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(20_000)
  length?: number | null;

  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(20_000)
  wheelbase?: number | null;

  @IsOptional()
  @IsArray()
  @ArrayUnique()
  @IsIn(FEATURE_KEYS, { each: true, message: 'Opcional desconhecido.' })
  features?: string[];

  @IsOptional()
  @IsArray()
  @ArrayMaxSize(8, { message: 'Envie no máximo 8 fotos.' })
  @Matches(IMAGE, { each: true, message: 'Endereço de foto inválido.' })
  images?: string[];
}

export class UpdateVehicleDto extends PartialType(CreateVehicleDto) {}

export const VEHICLE_STATUSES = ['stock', 'advertised', 'sold'] as const;
export type VehicleStatus = (typeof VEHICLE_STATUSES)[number];

export const VEHICLE_SORTS = [
  'recent',
  'price_asc',
  'price_desc',
  'kilometers',
  'year',
] as const;

export class ListVehiclesDto {
  @IsOptional()
  @IsIn(VEHICLE_STATUSES)
  status?: VehicleStatus;

  @IsOptional()
  @trimmed
  @IsString()
  @MaxLength(60)
  search?: string;

  @IsOptional()
  @IsIn(VEHICLE_SORTS)
  sort: (typeof VEHICLE_SORTS)[number] = 'recent';

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page: number = 1;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(60)
  limit: number = 12;
}
