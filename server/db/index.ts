import { drizzle } from "drizzle-orm/node-postgres";
import pg from "pg";
import { env } from "@/lib/env";
import * as schema from "./schema";

const { Pool } = pg;

declare global {
  var __dbPool: pg.Pool | undefined;
}

const connectionString = env.DATABASE_URL_POOLED ?? env.DATABASE_URL;

const pool =
  globalThis.__dbPool ??
  new Pool({
    connectionString,
    max: 10,
    idleTimeoutMillis: 30000,
    connectionTimeoutMillis: 10000,
  });

if (env.NODE_ENV !== "production") {
  globalThis.__dbPool = pool;
}

export const db = drizzle({ client: pool });
export type DbClient = typeof db;
export { pool, schema };

/**
 * Checks connectivity to the PostgreSQL database.
 * Returns true and latency in ms if successful, returns false with error if failed.
 */
export async function checkDatabaseHealth(): Promise<{
  connected: boolean;
  latencyMs: number;
  error?: string;
}> {
  const start = Date.now();
  try {
    const client = await pool.connect();
    try {
      await client.query("SELECT 1");
      return {
        connected: true,
        latencyMs: Date.now() - start,
      };
    } finally {
      client.release();
    }
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : String(err);
    return {
      connected: false,
      latencyMs: Date.now() - start,
      error: message,
    };
  }
}
