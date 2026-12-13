import { DataSource } from 'typeorm';

export async function cleanDatabase(dataSource: DataSource) {
  const queryRunner = dataSource.createQueryRunner();

  try {
    const tables = dataSource.entityMetadatas.filter(
      ({ tableType }) => tableType !== 'view',
    );

    for (const { tablePath } of tables) {
      await queryRunner.clearTable(tablePath, { cascade: true });
    }
  } finally {
    await queryRunner.release();
  }
}
