import { describe, expect, it } from "vitest";
import { hashUserPassword, verifyUserPassword } from "@/server/auth/password";
import { evaluateSignInEligibility, auth } from "@/server/auth";

describe("Better Auth Configuration & Security Helpers", () => {
  it("hashes and verifies passwords compatibly", async () => {
    const hash = await hashUserPassword("StrongPass#2026");
    expect(hash).not.toBe("StrongPass#2026");
    expect(
      await verifyUserPassword({ password: "StrongPass#2026", hash })
    ).toBe(true);
    expect(await verifyUserPassword({ password: "WrongPassword", hash })).toBe(
      false
    );
  });

  it("blocks sign-in eligibility when account is inactive", () => {
    expect(evaluateSignInEligibility({ isActive: false })).toEqual({
      allowed: false,
      reason: "ACCOUNT_INACTIVE",
    });
    expect(evaluateSignInEligibility({ isActive: true })).toEqual({
      allowed: true,
    });
  });

  it("configures Better Auth with emailAndPassword enabled and public sign-up disabled", () => {
    expect(auth.options.emailAndPassword?.enabled).toBe(true);
    expect(auth.options.emailAndPassword?.disableSignUp).toBe(true);
  });
});
