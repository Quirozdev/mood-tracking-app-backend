import { registerAs } from '@nestjs/config';
import { createDatabaseOptions } from '@/config/database.options';

export default registerAs('database', () => createDatabaseOptions());
