import { env } from "../lib/env";
import { pool } from "../server/db";
import { bootstrapInitialAdminAndDesignations } from "../features/users/services/user-service";

async function main() {
  const email = env.INITIAL_ADMIN_EMAIL ?? "admin@cpds.local";
  const password = env.INITIAL_ADMIN_PASSWORD ?? "ChangeMe#2026!";
  const name = env.INITIAL_ADMIN_NAME ?? "প্রধান প্রশাসক (System Admin)";

  console.log(`🔐 Bootstrapping initial Admin (${email}) and default designations...`);
  try {
    const result = await bootstrapInitialAdminAndDesignations({
      email,
      password,
      name,
    });
    console.log(
      `✅ Bootstrap complete: adminUserId=${result.adminUserId}, designationsSeeded=${result.designationsCount}`
    );
  } finally {
    await pool.end();
  }
}

main().catch((err) => {
  console.error("❌ Failed to bootstrap initial admin:", err);
  process.exit(1);
});
