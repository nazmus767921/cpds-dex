import { describe, expect, it } from "vitest";
import { DEFAULT_DESIGNATIONS } from "@/domain/designations/default-catalogue";
import {
  UserDomainError,
  normalizeUserEmail,
  validateAdminSafetyInvariant,
  createUserByAdmin,
} from "@/features/users/services/user-service";
import { AppAuthError } from "@/server/authorization";

describe("Default Designations & User Administration Rules", () => {
  it("defines the 5 confirmed Bengali designations and derived badge labels", () => {
    expect(DEFAULT_DESIGNATIONS).toHaveLength(5);
    expect(DEFAULT_DESIGNATIONS.map((d) => d.nameBn)).toEqual([
      "উপ-প্রধান",
      "সহকারী উপ-প্রধান - ১",
      "সহকারী উপ-প্রধান - ২",
      "গ্রুপ লিডার",
      "সহকারী গ্রুপ লিডার",
    ]);
    expect(DEFAULT_DESIGNATIONS.map((d) => d.badgeTypeLabel)).toEqual([
      "সবুজ",
      "হলুদ",
      "হলুদ",
      "কমলা",
      "লাল",
    ]);
  });

  it("normalizes email to lowercase and trimmed", () => {
    expect(normalizeUserEmail("  Admin@Example.COM ")).toBe("admin@example.com");
  });

  it("prevents demoting or deactivating the last active admin or deactivating self", () => {
    expect(() =>
      validateAdminSafetyInvariant({
        targetUser: { id: "a1", role: "admin", isActive: true },
        actorId: "a2",
        nextRole: "editor",
        activeAdminCount: 1,
      })
    ).toThrowError(UserDomainError);

    expect(() =>
      validateAdminSafetyInvariant({
        targetUser: { id: "a1", role: "admin", isActive: true },
        actorId: "a1",
        nextIsActive: false,
        activeAdminCount: 2,
      })
    ).toThrowError(UserDomainError);

    expect(() =>
      validateAdminSafetyInvariant({
        targetUser: { id: "a1", role: "admin", isActive: true },
        actorId: "a1",
        nextRole: "editor",
        activeAdminCount: 2,
      })
    ).toThrowError(UserDomainError);
  });

  it("rejects non-admin callers on createUserByAdmin before touching DB", async () => {
    await expect(
      createUserByAdmin(
        {
          id: "u2",
          name: "Viewer",
          email: "v@example.com",
          role: "viewer",
          isActive: true,
        },
        {
          name: "New User",
          email: "new@example.com",
          password: "Password123!",
          role: "editor",
        }
      )
    ).rejects.toThrowError(AppAuthError);
  });
});
