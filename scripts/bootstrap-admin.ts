import { randomUUID } from "node:crypto";
import { and, eq } from "drizzle-orm";
import { drizzle } from "drizzle-orm/node-postgres";
import pg from "pg";
import { env } from "../lib/env/index.ts";
import { jsonb, pgTable, text, timestamp, uuid } from "drizzle-orm/pg-core";
import { account, user } from "../server/db/schema/auth.ts";
import { designations } from "../server/db/schema/designations.ts";

const auditLogs = pgTable("audit_logs", {
  id: uuid("id").defaultRandom().primaryKey(),
  actorUserId: text("actor_user_id"),
  action: text("action").notNull(),
  entityType: text("entity_type").notNull(),
  entityId: text("entity_id").notNull(),
  afterState: jsonb("after_state"),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});
import { DEFAULT_DESIGNATIONS } from "../domain/designations/default-catalogue.ts";
import { hashUserPassword } from "../server/auth/password.ts";

const { Pool } = pg;

async function main() {
  const email = (env.INITIAL_ADMIN_EMAIL ?? "admin@cpds.local")
    .trim()
    .toLowerCase();
  const password = env.INITIAL_ADMIN_PASSWORD ?? "ChangeMe#2026!";
  const name = env.INITIAL_ADMIN_NAME ?? "প্রধান প্রশাসক (System Admin)";

  const pool = new Pool({
    connectionString: env.DATABASE_URL_POOLED ?? env.DATABASE_URL,
  });
  const db = drizzle({ client: pool });

  console.log(
    `🔐 Bootstrapping initial Admin (${email}) and default designations on Neon PostgreSQL...`
  );

  try {
    const passwordHash = await hashUserPassword(password);

    const result = await db.transaction(async (tx) => {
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
          .onConflictDoUpdate({
            target: designations.code,
            set: {
              nameBn: item.nameBn,
              category: item.category,
              badgeTypeLabel: item.badgeTypeLabel,
              reportPriority: item.reportPriority,
              positionOrder: item.positionOrder,
              updatedAt: new Date(),
            },
          });
      }

      const [existingUser] = await tx
        .select()
        .from(user)
        .where(eq(user.email, email))
        .limit(1);

      const now = new Date();
      let adminUserId: string;

      if (existingUser) {
        adminUserId = existingUser.id;
        await tx
          .update(user)
          .set({
            name,
            role: "admin",
            isActive: true,
            emailVerified: true,
            updatedAt: now,
          })
          .where(eq(user.id, existingUser.id));

        const [existingCredential] = await tx
          .select()
          .from(account)
          .where(
            and(
              eq(account.userId, existingUser.id),
              eq(account.providerId, "credential")
            )
          )
          .limit(1);

        if (existingCredential) {
          await tx
            .update(account)
            .set({ password: passwordHash, updatedAt: now })
            .where(eq(account.id, existingCredential.id));
        } else {
          await tx.insert(account).values({
            id: randomUUID(),
            accountId: existingUser.id,
            providerId: "credential",
            userId: existingUser.id,
            password: passwordHash,
            createdAt: now,
            updatedAt: now,
          });
        }
      } else {
        adminUserId = randomUUID();
        await tx.insert(user).values({
          id: adminUserId,
          name,
          email,
          emailVerified: true,
          role: "admin",
          isActive: true,
          createdAt: now,
          updatedAt: now,
        });
        await tx.insert(account).values({
          id: randomUUID(),
          accountId: adminUserId,
          providerId: "credential",
          userId: adminUserId,
          password: passwordHash,
          createdAt: now,
          updatedAt: now,
        });
      }

      await tx.insert(auditLogs).values({
        actorUserId: adminUserId,
        action: "system.bootstrap_admin",
        entityType: "user",
        entityId: adminUserId,
        afterState: {
          email,
          role: "admin",
          designationsCount: DEFAULT_DESIGNATIONS.length,
        },
      });

      return {
        adminUserId,
        designationsCount: DEFAULT_DESIGNATIONS.length,
      };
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
