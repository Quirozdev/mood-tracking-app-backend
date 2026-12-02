import { join } from 'path';
import { DataSourceOptions } from 'typeorm';

export const createDatabaseOptions = (): DataSourceOptions => ({
  type: 'postgres',
  host: process.env.DB_HOST,
  port: Number(process.env.DB_PORT),

  username: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,

  ssl: process.env.DB_SSL === 'true' ? { rejectUnauthorized: false } : false,

  entities: [join(__dirname, '/../**/*.entity{.ts,.js}')],
  migrations: [
    join(__dirname, '/../infrastructure/database/migrations/*{.ts,.js}'),
  ],

  synchronize: false,
});
