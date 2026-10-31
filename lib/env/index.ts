import { z } from "zod";

const envSchema = z.object({
  NODE_ENV: z
    .enum(["development", "test", "production"])
    .default("development"),
  PORT: z.coerce.number().default(3000),
  DATABASE_URL: z
    .string()
    .url("DATABASE_URL must be a valid PostgreSQL connection URL")
    .default("postgresql://postgres:postgres@localhost:5432/cpds_db"),
  DATABASE_URL_POOLED: z
    .string()
    .url("DATABASE_URL_POOLED must be a valid PostgreSQL connection URL")
    .optional(),
  NEON_AUTH_BASE_URL: z
    .string()
    .url("NEON_AUTH_BASE_URL must be a valid URL")
    .optional(),
  BETTER_AUTH_SECRET: z
    .string()
    .min(16, "BETTER_AUTH_SECRET must be at least 16 characters")
    .default("development_secret_only_change_in_production_min_16_chars"),
  BETTER_AUTH_URL: z
    .string()
    .url()
    .default("http://localhost:3000"),
  INITIAL_ADMIN_EMAIL: z
    .string()
    .email("INITIAL_ADMIN_EMAIL must be a valid email")
    .optional(),
  INITIAL_ADMIN_PASSWORD: z
    .string()
    .min(8, "INITIAL_ADMIN_PASSWORD must be at least 8 characters")
    .optional(),
  INITIAL_ADMIN_NAME: z.string().min(2).optional(),
});

export type Env = z.infer<typeof envSchema>;

function validateEnv(): Env {
  const result = envSchema.safeParse(process.env);

  if (!result.success) {
    console.error("❌ Invalid environment variables:", result.error.format());
    throw new Error(
      `Invalid environment variables: ${JSON.stringify(result.error.flatten().fieldErrors)}`
    );
  }

  return result.data;
}

export const env = validateEnv();
