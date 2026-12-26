import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "_template_categories_v" DROP CONSTRAINT "_template_categories_v_version_parent_id_template_categories_id_fk";
  
  ALTER TABLE "users_sessions" ADD COLUMN "refresh_count" numeric;
  ALTER TABLE "users_sessions" ADD COLUMN "refreshed_at" timestamp(3) with time zone;
  ALTER TABLE "users_sessions" ADD COLUMN "label" varchar;
  ALTER TABLE "users_sessions" ADD COLUMN "type" varchar;
  ALTER TABLE "users_sessions" ADD COLUMN "metadata" jsonb;
  ALTER TABLE "media" ADD COLUMN "_stored" boolean;
  ALTER TABLE "media" ADD COLUMN "_transforms" jsonb;
  ALTER TABLE "media" ADD COLUMN "original__stored" boolean;
  ALTER TABLE "media" ADD COLUMN "variants_gallery__stored" boolean;
  ALTER TABLE "media" ADD COLUMN "variants_card__stored" boolean;
  ALTER TABLE "_template_categories_v" ADD CONSTRAINT "_template_categories_v_version_parent_id_template_c_9d73a9ee_fk" FOREIGN KEY ("version_parent_id") REFERENCES "public"."template_categories"("id") ON DELETE set null ON UPDATE no action;`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "_template_categories_v" DROP CONSTRAINT "_template_categories_v_version_parent_id_template_c_9d73a9ee_fk";
  
  ALTER TABLE "_template_categories_v" ADD CONSTRAINT "_template_categories_v_version_parent_id_template_categories_id_fk" FOREIGN KEY ("version_parent_id") REFERENCES "public"."template_categories"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "users_sessions" DROP COLUMN "refresh_count";
  ALTER TABLE "users_sessions" DROP COLUMN "refreshed_at";
  ALTER TABLE "users_sessions" DROP COLUMN "label";
  ALTER TABLE "users_sessions" DROP COLUMN "type";
  ALTER TABLE "users_sessions" DROP COLUMN "metadata";
  ALTER TABLE "media" DROP COLUMN "_stored";
  ALTER TABLE "media" DROP COLUMN "_transforms";
  ALTER TABLE "media" DROP COLUMN "original__stored";
  ALTER TABLE "media" DROP COLUMN "variants_gallery__stored";
  ALTER TABLE "media" DROP COLUMN "variants_card__stored";`)
}
