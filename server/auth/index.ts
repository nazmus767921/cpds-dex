import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { APIError, createAuthMiddleware } from "better-auth/api";
import { nextCookies } from "better-auth/next-js";
import { eq } from "drizzle-orm";
import { headers } from "next/headers";
import { db, schema } from "@/server/db";
import { user } from "@/server/db/schema";
import { env } from "@/lib/env";
import { isValidRole, type Role } from "@/domain/authorization";
import type { AuthenticatedActor } from "@/server/authorization";
import { hashUserPassword, verifyUserPassword } from "./password";

export function evaluateSignInEligibility(
  userRecord: { isActive: boolean } | null | undefined
): { allowed: boolean; reason?: "ACCOUNT_INACTIVE" } {
  if (userRecord && !userRecord.isActive) {
    return { allowed: false, reason: "ACCOUNT_INACTIVE" };
  }
  return { allowed: true };
}

export const auth = betterAuth({
  trustedOrigins: [
    "https://my-app.trycloudflare.com",
    "http://localhost:3000"
  ],
  appName: "বিভাগীয় আনসার ডিভিশন রিপোর্টিং সিস্টেম",
  secret: env.BETTER_AUTH_SECRET,
  baseURL: env.BETTER_AUTH_URL,
  database: drizzleAdapter(db, {
    provider: "pg",
    schema,
  }),
  emailAndPassword: {
    enabled: true,
    disableSignUp: true,
    minPasswordLength: 8,
    maxPasswordLength: 128,
    password: {
      hash: hashUserPassword,
      verify: verifyUserPassword,
    },
  },
  user: {
    additionalFields: {
      role: {
        type: "string",
        required: true,
        defaultValue: "viewer",
        input: false,
      },
      isActive: {
        type: "boolean",
        required: true,
        defaultValue: true,
        input: false,
      },
    },
  },
  hooks: {
    before: createAuthMiddleware(async (ctx) => {
      if (ctx.path === "/sign-in/email") {
        const body = ctx.body as { email?: string } | undefined;
        const email = body?.email?.trim().toLowerCase();
        if (email) {
          const [existing] = await db
            .select({ isActive: user.isActive })
            .from(user)
            .where(eq(user.email, email))
            .limit(1);
          const check = evaluateSignInEligibility(existing);
          if (!check.allowed) {
            throw new APIError("FORBIDDEN", {
              message:
                "আপনার অ্যাকাউন্টটি নিষ্ক্রিয় করা হয়েছে। অনুগ্রহ করে প্রশাসকের সাথে যোগাযোগ করুন।",
            });
          }
        }
      }
    }),
  },
  plugins: [nextCookies()],
});

export async function getCurrentActor(
  customHeaders?: Headers
): Promise<AuthenticatedActor | null> {
  try {
    const reqHeaders = customHeaders ?? (await headers());
    const sessionData = await auth.api.getSession({
      headers: reqHeaders,
    });
    if (!sessionData?.user) {
      return null;
    }

    const [dbUser] = await db
      .select({
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        isActive: user.isActive,
      })
      .from(user)
      .where(eq(user.id, sessionData.user.id))
      .limit(1);

    if (!dbUser || !dbUser.isActive) {
      return null;
    }

    const role: Role = isValidRole(dbUser.role) ? dbUser.role : "viewer";

    return {
      id: dbUser.id,
      name: dbUser.name,
      email: dbUser.email,
      role,
      isActive: dbUser.isActive,
    };
  } catch {
    return null;
  }
}
