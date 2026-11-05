import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import { DEFAULT_DESIGNATIONS } from "../domain/designations/default-catalogue";
import { LOCAL_OWNER } from "../server/db/bootstrap";
import { designations, user } from "../server/db/schema";

const tarPath = path.join(os.tmpdir(), "cpds-vitest-pgdata.tar");

export async function setup() {
  const client = new PGlite();
  const db = drizzle({ client });

  await migrate(db, {
    migrationsFolder: path.resolve(process.cwd(), "drizzle", "migrations"),
  });

  await db.transaction(async (tx) => {
    for (const item of DEFAULT_DESIGNATIONS) {
      await tx
        .insert(designations)
        .values({
          code: item.code,
          nameBn: item.nameBn,
          category: item.category,
          badgeTypeLabel: item.badgeTypeLabel,
          reportPriority: item.reportPriority,
          positionOrder: item.positionOrder,
          isActive: true,
        })
        .onConflictDoNothing({ target: designations.code });
    }

    await tx
      .insert(user)
      .values({
        id: LOCAL_OWNER.id,
        name: LOCAL_OWNER.name,
        email: LOCAL_OWNER.email,
        emailVerified: true,
        role: "admin",
        isActive: true,
      })
      .onConflictDoNothing({ target: user.id });
  });

  const blob = await client.dumpDataDir("none");
  const buffer = Buffer.from(await blob.arrayBuffer());
  fs.writeFileSync(tarPath, buffer);
  await client.close();

  process.env.CPDS_VITEST_PGDATA_TAR = tarPath;
}

export async function teardown() {
  try {
    fs.unlinkSync(tarPath);
  } catch {
    // ignore
  }
}
