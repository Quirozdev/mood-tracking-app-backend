import { MigrationInterface, QueryRunner } from 'typeorm';

export class ReplaceAvatarUrlForAvatarKey1795889427532 implements MigrationInterface {
  name = 'ReplaceAvatarUrlForAvatarKey1795889427532';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "users" RENAME COLUMN "avatarUrl" TO "avatarKey"`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "users" RENAME COLUMN "avatarKey" TO "avatarUrl"`,
    );
  }
}
