/**
 * Runs once when the Next.js server starts, before any request is handled.
 * Prepares the embedded PGlite database (migrations + seed data).
 */
export async function register() {
  if (process.env.NEXT_RUNTIME === "nodejs") {
    const { ensureDatabaseReady } = await import("./server/db/bootstrap");
    await ensureDatabaseReady();
  }
}
