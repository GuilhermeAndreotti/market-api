import 'dotenv/config';
import { DataSource, type DataSourceOptions } from 'typeorm';
import { Admin } from '../modules/admins/admin.entity.js';
import { MercadoLivreAccount } from '../modules/integration/account.entity.js';
import { Listing } from '../modules/listings/listing.entity.js';
import { Vehicle } from '../modules/vehicles/vehicle.entity.js';
import { CreateVehiclesTable1710372164699 } from './migrations/1710372164699-createVehiclesTable.js';
import { UpdateVehiclesTable1714866666142 } from './migrations/1714866666142-update-vehicles-table.js';
import { AddContactSchedule1715040036492 } from './migrations/1715040036492-add-contactSchedule.js';
import { CreateUsersTable1715048883894 } from './migrations/1715048883894-create-users-table.js';
import { UpdateVehicleAddPermalink1716425714129 } from './migrations/1716425714129-update-vehicle-add-permalink.js';
import { UpdateAdminTable1717041747521 } from './migrations/1717041747521-update-admin-table.js';
import { AddFirstAccessAdmin1722206886122 } from './migrations/1722206886122-add-first-access-admin.js';
import { CreatePublicationTable1722789423716 } from './migrations/1722789423716-create-publication-table.js';
import { CreateAdmin1757766430883 } from './migrations/1757766430883-createAdmin.js';
import { RestructureSchema1798500000000 } from './migrations/1798500000000-restructure-schema.js';

export const dataSourceOptions: DataSourceOptions = {
  type: 'postgres',
  host: process.env.TYPEORM_HOST ?? 'localhost',
  port: Number(process.env.TYPEORM_PORT) || 5432,
  username: process.env.TYPEORM_USERNAME,
  password: process.env.TYPEORM_PASSWORD,
  database: process.env.TYPEORM_DATABASE,
  entities: [Vehicle, Listing, Admin, MercadoLivreAccount],
  migrations: [
    CreateVehiclesTable1710372164699,
    UpdateVehiclesTable1714866666142,
    AddContactSchedule1715040036492,
    CreateUsersTable1715048883894,
    UpdateVehicleAddPermalink1716425714129,
    UpdateAdminTable1717041747521,
    AddFirstAccessAdmin1722206886122,
    CreatePublicationTable1722789423716,
    CreateAdmin1757766430883,
    RestructureSchema1798500000000,
  ],
};

export default new DataSource(dataSourceOptions);
