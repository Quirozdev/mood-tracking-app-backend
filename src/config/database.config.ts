import { registerAs } from '@nestjs/config';
import { createDatabaseOptions } from './database.options';

export default registerAs('database', () => createDatabaseOptions());
