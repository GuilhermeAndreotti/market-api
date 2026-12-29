import type { MigrationInterface, QueryRunner } from 'typeorm';

/** Coluna varchar "true"/"false" antiga -> item da coluna `features`. */
const FEATURES: [column: string, key: string][] = [
  ['armored', 'armored'],
  ['has_abs_brakes', 'absBrakes'],
  ['has_air_conditioning', 'airConditioning'],
  ['has_alarm', 'alarm'],
  ['has_alloy_wheels', 'alloyWheels'],
  ['has_amfm_radio', 'amfmRadio'],
  ['has_auxiliary_port', 'auxiliaryPort'],
  ['has_windscreen_wiper', 'windscreenWiper'],
  ['has_usb', 'usb'],
  ['has_steering_wheel_control', 'steeringWheelControl'],
  ['has_power_door_locks', 'powerDoorLocks'],
  ['has_power_windows', 'powerWindows'],
  ['has_rain_sensor', 'rainSensor'],
  ['has_height_adjustable_driver_seat', 'heightAdjustableDriverSeat'],
  ['has_rear_foglights', 'rearFoglights'],
  ['has_sliding_roof', 'slidingRoof'],
  ['has_leather_upholstery', 'leatherUpholstery'],
  ['has_light_on_reminder', 'lightOnReminder'],
  ['has_mp3_player', 'mp3Player'],
  ['has_onboard_computer', 'onboardComputer'],
  ['has_parking_sensor', 'parkingSensor'],
  ['has_passenger_airbag', 'passengerAirbag'],
  ['has_curtain_airbag', 'curtainAirbag'],
  ['has_fog_light', 'fogLight'],
  ['has_rear_folding_seat', 'rearFoldingSeat'],
  ['has_electric_mirrors', 'electricMirrors'],
  ['has_autopilot', 'autopilot'],
];

const INTEGERS = [
  'vehicle_year',
  'door_quantity',
  'passenger_capacity',
  'kilometers',
  'fuel_capacity',
  'gear_number',
  'valves_per_cylinder',
  'height',
  'width',
  'length',
  'distance_between_axes',
];

const IMAGES = ['image1', 'image2', 'image3', 'image4'];

const DEFAULT_MASTER_HASH =
  '$2a$10$t0FItEyYvIiw/b9WOOvw4O8.RodZE3Z0/7yAfGQgM3aWISO7/6z8e';

const isTrue = (column: string) => `lower("${column}") IN ('true', 'sim')`;

// No máximo 9 dígitos, para um valor absurdo não estourar o int.
const toInteger = (column: string) =>
  `round(substring(replace("${column}", ',', '.') from '\\d{1,9}(?:\\.\\d+)?')::numeric)::int`;

export class RestructureSchema1798500000000 implements MigrationInterface {
  name = 'RestructureSchema1798500000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    // A tabela publications antiga não apontava para nenhum veículo e nunca foi
    // usada pela API; os dados do anúncio ficavam em vehicles.
    await queryRunner.query(`DROP TABLE "publications"`);
    await queryRunner.query(`
      CREATE TABLE "listings" (
        "listing_id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        "vehicle_id" uuid NOT NULL UNIQUE
          CONSTRAINT "FK_5f659e4dd4f4def501d21e6157c"
          REFERENCES "vehicles" ("vehicle_id") ON DELETE CASCADE,
        "title" varchar(60) NOT NULL,
        "description" text NOT NULL,
        "contact_schedule" varchar NOT NULL,
        "status" varchar(10) NOT NULL DEFAULT 'draft'
          CONSTRAINT "listings_status_check" CHECK ("status" IN ('draft', 'active', 'closed')),
        "item_id" varchar,
        "permalink" varchar,
        "last_error" text,
        "published_at" timestamptz,
        "created_at" timestamptz NOT NULL DEFAULT now(),
        "updated_at" timestamptz NOT NULL DEFAULT now()
      )`);
    await queryRunner.query(`
      INSERT INTO "listings" ("vehicle_id", "title", "description", "contact_schedule",
        "status", "item_id", "permalink", "published_at")
      SELECT "vehicle_id",
        left(COALESCE(NULLIF("title", ''), concat_ws(' ', "brand", "model", "vehicle_year")), 60),
        COALESCE("description", ''), COALESCE("contact_schedule", ''),
        CASE WHEN "published" AND "item_id" IS NOT NULL THEN 'active' ELSE 'draft' END,
        CASE WHEN "published" THEN "item_id" END,
        CASE WHEN "published" THEN "permalink" END,
        CASE WHEN "published" AND "item_id" IS NOT NULL THEN now() END
      FROM "vehicles"
      WHERE COALESCE("title", '') <> '' OR "published"`);

    await queryRunner.query(`
      ALTER TABLE "vehicles"
        ALTER COLUMN "vehicle_id" SET DEFAULT gen_random_uuid(),
        ADD "features" text[] NOT NULL DEFAULT '{}',
        ADD "images" text[] NOT NULL DEFAULT '{}',
        ADD "sold_at" timestamptz,
        ADD "created_at" timestamptz NOT NULL DEFAULT now(),
        ADD "updated_at" timestamptz NOT NULL DEFAULT now(),
        ALTER COLUMN "price" TYPE numeric(12, 2) USING round("price"::numeric, 2),
        ALTER COLUMN "single_owner" TYPE boolean USING COALESCE(${isTrue('single_owner')}, false),
        ${INTEGERS.map((c) => `ALTER COLUMN "${c}" TYPE int USING ${toInteger(c)}`).join(',\n')}`);
    await queryRunner.query(`
      UPDATE "vehicles" SET
        "single_owner" = COALESCE("single_owner", false),
        "brand" = COALESCE("brand", ''),
        "model" = COALESCE("model", ''),
        "license_plate" = NULLIF(upper(regexp_replace("license_plate", '[^A-Za-z0-9]', '', 'g')), ''),
        "images" = array_remove(ARRAY[${IMAGES.map((c) => `NULLIF("${c}", '')`).join(', ')}], NULL),
        "features" = array_remove(ARRAY[${FEATURES.map(([c, key]) => `CASE WHEN ${isTrue(c)} THEN '${key}' END`).join(', ')}], NULL)`);
    await queryRunner.query(`
      ALTER TABLE "vehicles"
        ALTER COLUMN "single_owner" SET DEFAULT false,
        ALTER COLUMN "single_owner" SET NOT NULL,
        ALTER COLUMN "brand" SET NOT NULL,
        ALTER COLUMN "model" SET NOT NULL,
        ${[
          'title',
          'description',
          'contact_schedule',
          'published',
          'item_id',
          'permalink',
          ...IMAGES,
          ...FEATURES.map(([c]) => c),
        ]
          .map((c) => `DROP COLUMN "${c}"`)
          .join(', ')}`);

    await queryRunner.query(`
      CREATE TABLE "mercado_livre_accounts" (
        "account_id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        "driver" varchar(10) NOT NULL UNIQUE,
        "seller_id" varchar,
        "access_token" varchar NOT NULL,
        "refresh_token" varchar NOT NULL,
        "expires_at" timestamptz NOT NULL,
        "connected_at" timestamptz NOT NULL DEFAULT now()
      )`);
    // access_code guardava, na verdade, o refresh token. Entra como expirado
    // para ser renovado no primeiro uso.
    await queryRunner.query(`
      INSERT INTO "mercado_livre_accounts" ("driver", "access_token", "refresh_token", "expires_at")
      SELECT 'http', "access_token", "access_code", now() FROM "admin"
      WHERE "is_master" AND "access_token" IS NOT NULL AND "access_code" IS NOT NULL
      LIMIT 1`);

    await queryRunner.query(`
      UPDATE "admin" SET
        "is_master" = COALESCE("is_master", false),
        "can_integrate" = COALESCE("can_integrate", false),
        "first_access" = COALESCE("first_access", false) OR COALESCE("password" = '${DEFAULT_MASTER_HASH}', false)`);
    await queryRunner.query(`
      ALTER TABLE "admin"
        ALTER COLUMN "admin_id" SET DEFAULT gen_random_uuid(),
        ALTER COLUMN "is_master" SET NOT NULL,
        ALTER COLUMN "can_integrate" SET DEFAULT false,
        ALTER COLUMN "can_integrate" SET NOT NULL,
        ALTER COLUMN "first_access" SET NOT NULL,
        DROP COLUMN "access_token",
        DROP COLUMN "access_code",
        DROP COLUMN "can_create_users"`);
    await queryRunner.query(
      `CREATE UNIQUE INDEX "admin_login_unique" ON "admin" (lower("login"))`,
    );
  }

  /** Volta ao formato antigo. A data de venda não tinha coluna e se perde. */
  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX "admin_login_unique"`);
    await queryRunner.query(`
      ALTER TABLE "admin"
        ALTER COLUMN "admin_id" DROP DEFAULT,
        ALTER COLUMN "is_master" DROP NOT NULL,
        ALTER COLUMN "can_integrate" DROP NOT NULL,
        ALTER COLUMN "can_integrate" DROP DEFAULT,
        ALTER COLUMN "first_access" DROP NOT NULL,
        ADD "access_token" varchar,
        ADD "access_code" varchar,
        ADD "can_create_users" boolean`);
    await queryRunner.query(`
      UPDATE "admin" SET "can_create_users" = "is_master"`);
    await queryRunner.query(`
      UPDATE "admin" SET "access_token" = a."access_token", "access_code" = a."refresh_token"
      FROM "mercado_livre_accounts" a WHERE a."driver" = 'http' AND "admin"."is_master"`);
    await queryRunner.query(`DROP TABLE "mercado_livre_accounts"`);

    await queryRunner.query(`
      ALTER TABLE "vehicles"
        ALTER COLUMN "vehicle_id" DROP DEFAULT,
        ALTER COLUMN "brand" DROP NOT NULL,
        ALTER COLUMN "model" DROP NOT NULL,
        ALTER COLUMN "single_owner" DROP NOT NULL,
        ALTER COLUMN "single_owner" DROP DEFAULT,
        ALTER COLUMN "single_owner" TYPE varchar USING "single_owner"::varchar,
        ALTER COLUMN "price" TYPE float8,
        ${INTEGERS.map((c) => `ALTER COLUMN "${c}" TYPE varchar USING "${c}"::varchar`).join(', ')},
        ADD "title" varchar, ADD "description" varchar, ADD "contact_schedule" varchar,
        ADD "published" boolean NOT NULL DEFAULT false,
        ADD "item_id" varchar, ADD "permalink" varchar,
        ${[...IMAGES, ...FEATURES.map(([c]) => c)].map((c) => `ADD "${c}" varchar`).join(', ')}`);
    await queryRunner.query(`
      UPDATE "vehicles" SET
        ${IMAGES.map((c, i) => `"${c}" = "images"[${i + 1}]`).join(', ')},
        ${FEATURES.map(([c, key]) => `"${c}" = ('${key}' = ANY("features"))::varchar`).join(', ')}`);
    await queryRunner.query(`
      UPDATE "vehicles" SET "title" = l."title", "description" = l."description",
        "contact_schedule" = l."contact_schedule", "published" = l."status" = 'active',
        "item_id" = l."item_id", "permalink" = l."permalink"
      FROM "listings" l WHERE l."vehicle_id" = "vehicles"."vehicle_id"`);
    await queryRunner.query(`
      ALTER TABLE "vehicles" DROP COLUMN "features", DROP COLUMN "images",
        DROP COLUMN "sold_at", DROP COLUMN "created_at", DROP COLUMN "updated_at"`);
    await queryRunner.query(`DROP TABLE "listings"`);
    await queryRunner.query(`
      CREATE TABLE "publications" (
        "publication_id" uuid PRIMARY KEY, "price" float8, "description" varchar,
        "contactSchedule" varchar, "published" boolean NOT NULL DEFAULT false
      )`);
  }
}
