import 'dotenv/config';
import { DataSource } from 'typeorm';
import { createDatabaseOptions } from '../../config/database.options';

export default new DataSource(createDatabaseOptions());
