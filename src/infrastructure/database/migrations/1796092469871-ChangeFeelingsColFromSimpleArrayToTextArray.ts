import { MigrationInterface, QueryRunner } from 'typeorm';

export class ChangeFeelingsColFromSimpleArrayToTextArray1796092469871 implements MigrationInterface {
  name = 'ChangeFeelingsColFromSimpleArrayToTextArray1796092469871';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "mood_entries" DROP COLUMN "feelings"`,
    );
    await queryRunner.query(
      `ALTER TABLE "mood_entries" ADD "feelings" text array NOT NULL`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "mood_entries" DROP COLUMN "feelings"`,
    );
    await queryRunner.query(
      `ALTER TABLE "mood_entries" ADD "feelings" text NOT NULL`,
    );
  }
}
