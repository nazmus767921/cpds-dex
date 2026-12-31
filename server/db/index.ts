import fs from "node:fs";
import path from "node:path";
import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import * as schema from "./schema";

/**
 * Embedded PostgreSQL (PGlite) for the offline desktop build.
 *
 * Exactly one PGlite instance may own a filesystem data directory at a time,
 * so the client is cached on `globalThis`. During automated tests (`VITEST` or
 * `NODE_ENV === "test"`) without an explicit `CPDS_DATA_DIR`, each worker loads
 * the pre-migrated template snapshot into memory to avoid cross-worker locking.
 */
declare global {
  var __cpdsPglite: PGlite | undefined;
  var __cpdsPgliteClosing: Promise<void> | undefined;
}

export function getDataDir(): string {
  if (process.env.CPDS_DATA_DIR) {
    return path.resolve(process.env.CPDS_DATA_DIR);
  }
  if (
    process.env.NODE_ENV === "test" ||
    process.env.VITEST ||
    process.env.NEXT_PHASE === "phase-production-build"
  ) {
    return "memory://";
  }
  return path.resolve(process.cwd(), "storage", "pgdata");
}

function createClient(): PGlite {
  const dataDir = getDataDir();
  if (dataDir === "memory://") {
    const tarPath = process.env.CPDS_VITEST_PGDATA_TAR;
    if (tarPath && fs.existsSync(tarPath)) {
      const buf = fs.readFileSync(tarPath);
      return new PGlite({ loadDataDir: new Blob([buf]) });
    }
    return new PGlite();
  }
  fs.mkdirSync(dataDir, { recursive: true });
  return new PGlite(dataDir);
}

const client = globalThis.__cpdsPglite ?? createClient();
globalThis.__cpdsPglite = client;

export const db = drizzle({ client });
export type DbClient = typeof db;
export { client as pglite, schema };

/**
 * Checks that the embedded database answers queries.
 */
export async function checkDatabaseHealth(): Promise<{
  connected: boolean;
  latencyMs: number;
  error?: string;
}> {
  const start = Date.now();
  try {
    await client.query("SELECT 1");
    return { connected: true, latencyMs: Date.now() - start };
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : String(err);
    return { connected: false, latencyMs: Date.now() - start, error: message };
  }
}

/**
 * Flushes WAL via CHECKPOINT and closes the embedded PGlite instance cleanly
 * so `postmaster.pid` is removed and the data directory is never left corrupt
 * before the desktop shell terminates the server process.
 */
export function closeDatabase(): Promise<void> {
  globalThis.__cpdsPgliteClosing ??= (async () => {
    try {
      await client.exec("CHECKPOINT");
    } catch {
      // Best-effort checkpoint; still proceed to close()
    }
    try {
      await client.close();
    } catch {
      // Already closed or shutting down
    }
  })();
  return globalThis.__cpdsPgliteClosing;
}
