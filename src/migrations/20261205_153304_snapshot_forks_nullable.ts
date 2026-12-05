import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "repository_snapshots" ALTER COLUMN "forks" DROP NOT NULL;
  ALTER TABLE "repository_snapshots" ALTER COLUMN "open_issues" DROP NOT NULL;`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "repository_snapshots" ALTER COLUMN "forks" SET NOT NULL;
  ALTER TABLE "repository_snapshots" ALTER COLUMN "open_issues" SET NOT NULL;`)
}
