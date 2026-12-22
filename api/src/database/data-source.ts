import { config } from 'dotenv';
import { resolve } from 'path';
import { DataSource } from 'typeorm';
import { typeOrmOptions } from './typeorm.options';

config({ path: resolve(__dirname, '../../.env') });
config({ path: resolve(__dirname, '../../../.env') });

const databaseUrl = process.env.DATABASE_URL;
if (!databaseUrl) {
  throw new Error('DATABASE_URL is not set');
}

export default new DataSource(typeOrmOptions(databaseUrl));
