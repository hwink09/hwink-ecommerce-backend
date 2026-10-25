import { MigrationInterface, QueryRunner } from 'typeorm';

export class UpdateUserGender1791920182990 implements MigrationInterface {
  name = 'UpdateUserGender1791920182990';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "user" ALTER COLUMN "gender" DROP NOT NULL`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "user" ALTER COLUMN "gender" SET NOT NULL`,
    );
  }
}
