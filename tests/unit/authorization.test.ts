import { describe, expect, it } from "vitest";
import {
  ROLES,
  hasPermission,
  getPermissionsForRole,
  isValidRole,
  ROLE_LABELS_BN,
} from "@/domain/authorization";
import {
  AppAuthError,
  assertAuthenticatedActor,
  assertPermission,
  assertRole,
  type AuthenticatedActor,
} from "@/server/authorization";

describe("Domain RBAC & Server Authorization Guards", () => {
  it("validates roles and Bengali labels", () => {
    expect(ROLES).toEqual(["admin", "editor", "viewer"]);
    expect(isValidRole("admin")).toBe(true);
    expect(isValidRole("editor")).toBe(true);
    expect(isValidRole("viewer")).toBe(true);
    expect(isValidRole("superadmin")).toBe(false);
    expect(isValidRole(null)).toBe(false);
    expect(ROLE_LABELS_BN.admin).toBe("অ্যাডমিন");
    expect(ROLE_LABELS_BN.editor).toBe("এডিটর");
    expect(ROLE_LABELS_BN.viewer).toBe("ভিউয়ার");
  });

  it("enforces exact permission matrix for admin, editor, and viewer", () => {
    expect(hasPermission("admin", "users:manage")).toBe(true);
    expect(hasPermission("admin", "people:archive")).toBe(true);
    expect(hasPermission("admin", "audit:view")).toBe(true);
    expect(hasPermission("admin", "settings:manage")).toBe(true);
    expect(hasPermission("admin", "reports:configure")).toBe(true);

    expect(hasPermission("editor", "people:view")).toBe(true);
    expect(hasPermission("editor", "people:create")).toBe(true);
    expect(hasPermission("editor", "people:update")).toBe(true);
    expect(hasPermission("editor", "imports:manage")).toBe(true);
    expect(hasPermission("editor", "groups:create")).toBe(true);
    expect(hasPermission("editor", "groups:update")).toBe(true);
    expect(hasPermission("editor", "groups:assign")).toBe(true);
    expect(hasPermission("editor", "reports:generate")).toBe(true);
    expect(hasPermission("editor", "reports:export")).toBe(true);
    expect(hasPermission("editor", "reports:configure")).toBe(true);
    expect(hasPermission("editor", "people:archive")).toBe(false);
    expect(hasPermission("editor", "users:manage")).toBe(false);
    expect(hasPermission("editor", "audit:view")).toBe(false);
    expect(hasPermission("editor", "settings:manage")).toBe(false);

    expect(hasPermission("viewer", "people:view")).toBe(true);
    expect(hasPermission("viewer", "groups:view")).toBe(true);
    expect(hasPermission("viewer", "reports:view")).toBe(true);
    expect(hasPermission("viewer", "reports:generate")).toBe(true);
    expect(hasPermission("viewer", "reports:export")).toBe(true);
    expect(hasPermission("viewer", "reports:configure")).toBe(false);
    expect(hasPermission("viewer", "people:create")).toBe(false);
    expect(hasPermission("viewer", "people:update")).toBe(false);
    expect(hasPermission("viewer", "people:archive")).toBe(false);
    expect(hasPermission("viewer", "groups:create")).toBe(false);
    expect(hasPermission("viewer", "groups:assign")).toBe(false);
    expect(hasPermission("viewer", "imports:manage")).toBe(false);
    expect(hasPermission("viewer", "users:manage")).toBe(false);
    expect(hasPermission("viewer", "audit:view")).toBe(false);
    expect(getPermissionsForRole("viewer")).not.toContain("people:update");
  });

  it("rejects unauthenticated and inactive actors in server guards", () => {
    expect(() => assertAuthenticatedActor(null)).toThrowError(AppAuthError);
    try {
      assertAuthenticatedActor(null);
    } catch (err) {
      expect(err).toBeInstanceOf(AppAuthError);
      expect((err as AppAuthError).code).toBe("UNAUTHENTICATED");
      expect((err as AppAuthError).status).toBe(401);
    }

    const inactiveActor: AuthenticatedActor = {
      id: "u1",
      name: "Test",
      email: "t@example.com",
      role: "admin",
      isActive: false,
    };
    try {
      assertAuthenticatedActor(inactiveActor);
    } catch (err) {
      expect((err as AppAuthError).code).toBe("ACCOUNT_INACTIVE");
      expect((err as AppAuthError).status).toBe(403);
    }
  });

  it("enforces permission and role assertions on active actors", () => {
    const viewer: AuthenticatedActor = {
      id: "u2",
      name: "Viewer",
      email: "v@example.com",
      role: "viewer",
      isActive: true,
    };
    expect(assertPermission(viewer, "people:view")).toEqual(viewer);
    expect(() => assertPermission(viewer, "people:create")).toThrowError(
      AppAuthError
    );
    expect(() => assertRole(viewer, ["admin", "editor"])).toThrowError(
      AppAuthError
    );
  });
});
