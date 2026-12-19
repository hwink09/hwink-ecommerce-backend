import { MigrationInterface, QueryRunner } from 'typeorm';

export class RefineProductSchema1797666397747 implements MigrationInterface {
  name = 'RefineProductSchema1797666397747';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE "product_attribute" ("id" uuid NOT NULL, "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "product_id" uuid NOT NULL, "attr_key" character varying(255) NOT NULL, "attr_value" text NOT NULL, "attr_group" character varying(255), "display_order" integer NOT NULL DEFAULT '0', "is_filterable" boolean NOT NULL DEFAULT false, CONSTRAINT "PK_f9b91f38df3dbbe481d9e056e5e" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_c8f119684d209b55cf5e8b4253" ON "product_attribute"  ("product_id") `,
    );
    await queryRunner.query(
      `ALTER TABLE "product" ALTER COLUMN "sku" TYPE varchar(255)`,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "uq_product_option_product_id_name" ON "product_option"  ("product_id", "name") `,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "uq_product_option_value_option_id_value" ON "product_option_value"  ("option_id", "value") `,
    );
    await queryRunner.query(
      `ALTER TABLE "product_attribute" ADD CONSTRAINT "FK_c8f119684d209b55cf5e8b42532" FOREIGN KEY ("product_id") REFERENCES "product"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "product_attribute" DROP CONSTRAINT "FK_c8f119684d209b55cf5e8b42532"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."uq_product_option_value_option_id_value"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."uq_product_option_product_id_name"`,
    );
    await queryRunner.query(
      `ALTER TABLE "product" ALTER COLUMN "sku" TYPE varchar`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."IDX_c8f119684d209b55cf5e8b4253"`,
    );
    await queryRunner.query(`DROP TABLE "product_attribute"`);
  }
}
