import { describe, expect, it } from "vitest";
import {
  getAllGroupsReportData,
  getGroupReportData,
} from "@/features/reports/services/group-report-service";
import type { AuthenticatedActor } from "@/server/authorization";
import { db } from "@/server/db";
import { groups } from "@/server/db/schema";
import { eq } from "drizzle-orm";

describe("Group Report Service Integration", () => {
  const adminActor: AuthenticatedActor = {
    id: "admin-user-id",
    name: "Admin User",
    email: "admin@example.com",
    role: "admin",
    isActive: true,
  };

  const viewerActor: AuthenticatedActor = {
    id: "viewer-user-id",
    name: "Viewer User",
    email: "viewer@example.com",
    role: "viewer",
    isActive: true,
  };

  const inactiveActor: AuthenticatedActor = {
    id: "inactive-user",
    name: "Inactive User",
    email: "inactive@example.com",
    role: "viewer",
    isActive: false,
  };

  it("fetches all active groups report data for admin and viewer", async () => {
    const payload = await getAllGroupsReportData(adminActor);
    expect(payload).toBeDefined();
    expect(typeof payload.totalGroups).toBe("number");
    expect(typeof payload.totalMembers).toBe("number");
    expect(Array.isArray(payload.groups)).toBe(true);

    const viewerPayload = await getAllGroupsReportData(viewerActor);
    expect(viewerPayload.totalGroups).toBe(payload.totalGroups);
  });

  it("fetches a single group report and verifies leader is excluded from rows", async () => {
    // Find an active group from the database
    const [existingGroup] = await db
      .select({ id: groups.id })
      .from(groups)
      .where(eq(groups.status, "active"))
      .limit(1);

    if (existingGroup) {
      const payload = await getGroupReportData(existingGroup.id, adminActor);
      expect(payload).toBeDefined();
      expect(payload.groupId).toBe(existingGroup.id);
      expect(payload.exportSlug).toBeDefined();
      expect(Array.isArray(payload.rows)).toBe(true);

      // Verify leader is not in rows
      if (payload.leader) {
        const rowPersonIds = payload.rows.map((r) => r.personId);
        expect(rowPersonIds).not.toContain(payload.leader.id);
      }
    }
  });

  it("rejects unauthorized inactive actors", async () => {
    await expect(getAllGroupsReportData(inactiveActor)).rejects.toThrow();
  });
});
