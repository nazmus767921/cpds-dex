import path from "node:path";
import { migrate } from "drizzle-orm/pglite/migrator";
import { db, getDataDir } from "./index";
import { designations, user } from "./schema";
import { DEFAULT_DESIGNATIONS } from "@/domain/designations/default-catalogue";

/**
 * Fixed identity of the single local operator. The desktop build has no login;
 * this row exists so that `created_by` / `generated_by` foreign keys stay valid.
 */
export const LOCAL_OWNER = {
  id: "local-owner",
  name: "স্থানীয় ব্যবহারকারী",
  email: "owner@cpds.local",
} as const;

declare global {
  var __cpdsDbReady: Promise<void> | undefined;
}

function getMigrationsDir(): string {
  return process.env.CPDS_MIGRATIONS_DIR
    ? path.resolve(process.env.CPDS_MIGRATIONS_DIR)
    : path.resolve(process.cwd(), "drizzle", "migrations");
}

function isPgliteAbortError(err: unknown): boolean {
  const candidates: unknown[] = [err];
  if (err && typeof err === "object" && "cause" in err) {
    candidates.push((err as { cause?: unknown }).cause);
  }
  return candidates.some((c) => {
    const message = c instanceof Error ? c.message : String(c ?? "");
    return message.includes("Aborted(");
  });
}

async function bootstrap(): Promise<void> {
  try {
    await migrate(db, { migrationsFolder: getMigrationsDir() });
  } catch (err) {
    const dataDir = getDataDir();
    if (dataDir !== "memory://" && isPgliteAbortError(err)) {
      console.error(
        `[CPDS DB] PGlite aborted while opening "${dataDir}". ` +
          `This usually indicates a corrupted WAL/checkpoint after an unclean shutdown. ` +
          `Existing data was NOT deleted. Rename "${dataDir}" to keep a backup and restart the app to initialize a clean database.`
      );
    }
    throw err;
  }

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
}

/**
 * Applies bundled migrations and seeds the designation catalogue and the local
 * owner row. Idempotent and memoised per process.
 */
export function ensureDatabaseReady(): Promise<void> {
  globalThis.__cpdsDbReady ??= bootstrap().catch((err) => {
    globalThis.__cpdsDbReady = undefined;
    throw err;
  });
  return globalThis.__cpdsDbReady;
}
