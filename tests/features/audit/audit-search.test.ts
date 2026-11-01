import { describe, it, expect, beforeAll } from "vitest";
import { db } from "@/server/db";
import { user } from "@/server/db/schema";
import { listAuditLogsForAdmin } from "@/features/audit/services/audit-service";
import type { AuthenticatedActor } from "@/server/authorization";

describe("audit search and filtering", () => {
  let adminActor: AuthenticatedActor;
  let viewerActor: AuthenticatedActor;

  beforeAll(async () => {
    const [u] = await db.select().from(user).limit(1);
    expect(u).toBeDefined();

    adminActor = {
      id: u.id,
      name: u.name,
      email: u.email,
      role: "admin",
      isActive: true,
    };

    viewerActor = {
      id: "viewer-audit-id",
      name: "Viewer User",
      email: "viewer@example.com",
      role: "viewer",
      isActive: true,
    };
  });

  it("filters audit logs by entityType", async () => {
    const logs = await listAuditLogsForAdmin(adminActor, {
      entityType: "group",
      limit: 10,
    });

    expect(Array.isArray(logs)).toBe(true);
    for (const log of logs) {
      expect(log.entityType).toBe("group");
    }
  });

  it("filters audit logs by action", async () => {
    const logs = await listAuditLogsForAdmin(adminActor, {
      action: "group.created",
      limit: 10,
    });

    expect(Array.isArray(logs)).toBe(true);
    for (const log of logs) {
      expect(log.action).toBe("group.created");
    }
  });

  it("searches audit logs by query text", async () => {
    const logs = await listAuditLogsForAdmin(adminActor, {
      search: "group",
      limit: 10,
    });

    expect(Array.isArray(logs)).toBe(true);
  });

  it("rejects non-admin actor with 403", async () => {
    await expect(
      listAuditLogsForAdmin(viewerActor, { limit: 10 })
    ).rejects.toThrow();
  });
});
