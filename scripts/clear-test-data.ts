import fs from "node:fs";
import path from "node:path";
import pg from "pg";
import { env } from "../lib/env/index.ts";

const { Pool } = pg;

async function clearTestData() {
  const pool = new Pool({
    connectionString: env.DATABASE_URL_POOLED ?? env.DATABASE_URL,
  });

  const client = await pool.connect();

  const tables = [
    "user",
    "session",
    "account",
    "verification",
    "designations",
    "people",
    "groups",
    "group_memberships",
    "import_batches",
    "import_rows",
    "report_runs",
    "report_snapshots",
    "audit_logs",
  ];

  async function getCounts(): Promise<Record<string, number>> {
    const counts: Record<string, number> = {};
    for (const t of tables) {
      const res = await client.query(`SELECT count(*)::int AS count FROM "${t}"`);
      counts[t] = res.rows[0].count;
    }
    return counts;
  }

  console.log("📊 Inspecting database counts before cleanup...");
  const beforeCounts = await getCounts();
  console.table(beforeCounts);

  try {
    await client.query("BEGIN");

    console.log("🧹 Clearing test reports, memberships, groups, imports, and people...");
    await client.query(`
      TRUNCATE TABLE
        "report_snapshots",
        "report_runs",
        "group_memberships",
        "groups",
        "import_rows",
        "import_batches",
        "people"
      CASCADE;
    `);

    console.log("🧹 Clearing test audit logs...");
    await client.query(`
      DELETE FROM "audit_logs"
      WHERE "action" != 'system.bootstrap_admin';
    `);

    console.log("🧹 Clearing test users (keeping system admin)...");
    const adminEmail = (env.INITIAL_ADMIN_EMAIL ?? "admin@cpds.local").trim().toLowerCase();
    await client.query(
      `
      DELETE FROM "user"
      WHERE LOWER("email") != $1;
    `,
      [adminEmail]
    );

    // Clean any orphaned accounts or sessions
    await client.query(
      `
      DELETE FROM "account"
      WHERE "user_id" NOT IN (SELECT id FROM "user" WHERE LOWER("email") = $1);
    `,
      [adminEmail]
    );

    await client.query(
      `
      DELETE FROM "session"
      WHERE "user_id" NOT IN (SELECT id FROM "user" WHERE LOWER("email") = $1);
    `,
      [adminEmail]
    );

    await client.query(`DELETE FROM "verification";`);

    await client.query("COMMIT");
    console.log("✅ Database test data cleared successfully!");

    // Clean up storage/reports files
    const reportsDir = path.resolve(process.cwd(), "storage", "reports");
    if (fs.existsSync(reportsDir)) {
      const files = fs.readdirSync(reportsDir);
      let removedFiles = 0;
      for (const file of files) {
        if (file === ".gitkeep") continue;
        fs.unlinkSync(path.join(reportsDir, file));
        removedFiles++;
      }
      console.log(`📁 Cleaned ${removedFiles} orphaned test file(s) from storage/reports`);
    }

    console.log("\n📊 Inspecting database counts after cleanup...");
    const afterCounts = await getCounts();
    console.table(afterCounts);
  } catch (error) {
    await client.query("ROLLBACK");
    console.error("❌ Failed to clear test data, rolled back transaction:", error);
    process.exitCode = 1;
  } finally {
    client.release();
    await pool.end();
  }
}

clearTestData().catch((err) => {
  console.error("Fatal error:", err);
  process.exit(1);
});
