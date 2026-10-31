import { describe, it, expect } from "vitest";
import { env } from "@/lib/env";

describe("Environment Validation (Phase 0)", () => {
  it("should have validated NODE_ENV", () => {
    expect(["development", "test", "production"]).toContain(env.NODE_ENV);
  });

  it("should have a default or configured DATABASE_URL", () => {
    expect(env.DATABASE_URL).toBeDefined();
    expect(env.DATABASE_URL.startsWith("postgresql://")).toBe(true);
  });

  it("should have a BETTER_AUTH_SECRET with minimum length", () => {
    expect(env.BETTER_AUTH_SECRET).toBeDefined();
    expect(env.BETTER_AUTH_SECRET.length).toBeGreaterThanOrEqual(16);
  });

  it("should have a valid BETTER_AUTH_URL", () => {
    expect(env.BETTER_AUTH_URL).toBeDefined();
    expect(env.BETTER_AUTH_URL.startsWith("http")).toBe(true);
  });
});
