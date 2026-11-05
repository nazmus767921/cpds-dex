/**
 * Desktop smoke test: applies the bundled Drizzle migrations to a throwaway
 * PGlite data directory and exercises the Postgres features the app relies on
 * (gen_random_uuid, jsonb, ilike, onConflictDoUpdate, async transactions).
 *
 * Run: node scripts/desktop/verify-pglite.ts
 */
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import { eq, ilike } from "drizzle-orm";
import { designations } from "../../server/db/schema/designations.ts";

const dataDir = fs.mkdtempSync(path.join(os.tmpdir(), "cpds-pglite-"));

async function main() {
  const started = Date.now();
  const client = new PGlite(dataDir);
  const db = drizzle({ client });

  await migrate(db, {
    migrationsFolder: path.resolve(process.cwd(), "drizzle", "migrations"),
  });
  console.log(`migrations applied in ${Date.now() - started} ms`);

  // onConflictDoUpdate + async transaction
  await db.transaction(async (tx) => {
    for (let i = 0; i < 2; i++) {
      await tx
        .insert(designations)
        .values({
          code: "spike_code",
          nameBn: "পরীক্ষা",
          category: "deputy_head",
          badgeTypeLabel: "সবুজ",
          reportPriority: 1,
          positionOrder: 1,
          isActive: true,
        } as typeof designations.$inferInsert)
        .onConflictDoUpdate({
          target: designations.code,
          set: { nameBn: `পরীক্ষা ${i}` },
        });
    }
  });

  // rollback path
  try {
    await db.transaction(async (tx) => {
      await tx
        .update(designations)
        .set({ nameBn: "should-rollback" })
        .where(eq(designations.code, "spike_code"));
      throw new Error("intentional");
    });
  } catch {
    /* expected */
  }

  const rows = await db
    .select()
    .from(designations)
    .where(ilike(designations.nameBn, "%পরীক্ষা%"));
  if (rows.length !== 1 || rows[0].nameBn !== "পরীক্ষা 1") {
    throw new Error(`unexpected designation rows: ${JSON.stringify(rows)}`);
  }
  console.log("ilike + upsert + rollback OK:", rows[0].nameBn);

  // jsonb round-trip on a migrated table
  const jsonRes = await client.query<{ v: { a: number; b: string } }>(
    `SELECT $1::jsonb AS v`,
    [JSON.stringify({ a: 1, b: "বাংলা" })]
  );
  if (jsonRes.rows[0].v.b !== "বাংলা") throw new Error("jsonb round-trip failed");
  const tables = await client.query<{ n: number }>(
    `SELECT count(*)::int AS n FROM information_schema.tables WHERE table_schema = 'public'`
  );
  console.log(`jsonb OK, public tables: ${tables.rows[0].n}`);

  await client.close();
  console.log(`PGlite smoke test passed in ${Date.now() - started} ms`);
}

main()
  .catch((err) => {
    console.error("PGlite smoke test FAILED:", err);
    process.exitCode = 1;
  })
  .finally(() => {
    fs.rmSync(dataDir, { recursive: true, force: true });
  });
