import { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateProductImageTable1791231790656 implements MigrationInterface {
  name = 'CreateProductImageTable1791231790656';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE "produc_image" ("id" uuid NOT NULL, "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "product_id" uuid NOT NULL, "image_key" text NOT NULL, "alt_text" character varying(255), "display_order" integer NOT NULL DEFAULT '0', "is_primary" boolean NOT NULL DEFAULT false, CONSTRAINT "PK_200160abc52b621257457e4a7a5" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_0f36fb4603d2489a003f6e1586" ON "produc_image"  ("product_id") `,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "uq_primary_image_per_product" ON "produc_image"  ("product_id") WHERE "is_primary" = true`,
    );
    await queryRunner.query(
      `ALTER TABLE "produc_image" ADD CONSTRAINT "FK_0f36fb4603d2489a003f6e1586d" FOREIGN KEY ("product_id") REFERENCES "product"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "produc_image" DROP CONSTRAINT "FK_0f36fb4603d2489a003f6e1586d"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."uq_primary_image_per_product"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."IDX_0f36fb4603d2489a003f6e1586"`,
    );
    await queryRunner.query(`DROP TABLE "produc_image"`);
  }
}
