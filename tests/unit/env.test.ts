import { describe, expect, it } from "vitest";
import { env } from "@/lib/env";

describe("env configuration", () => {
  it("provides valid NODE_ENV and numeric PORT defaults", () => {
    expect(["development", "test", "production"]).toContain(env.NODE_ENV);
    expect(typeof env.PORT).toBe("number");
    expect(env.PORT).toBeGreaterThan(0);
  });
});
