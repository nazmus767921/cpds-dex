import { describe, expect, it } from "vitest";
import { getCombinedReportData } from "@/features/reports/services/combined-report-service";
import type { AuthenticatedActor } from "@/server/authorization";

describe("Combined Report Service Integration", () => {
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

  it("fetches active organizational data and returns structured report payload for admin", async () => {
    const payload = await getCombinedReportData(adminActor);

    expect(payload).toBeDefined();
    expect(payload.metadata).toBeDefined();
    expect(payload.metadata.eventName).toBeDefined();
    expect(payload.readiness).toBeDefined();
    expect(typeof payload.readiness.totalActivePersonnel).toBe("number");
    expect(typeof payload.readiness.totalIncludedRows).toBe("number");
    expect(Array.isArray(payload.rows)).toBe(true);

    // If rows exist, ensure continuous serial numbering
    payload.rows.forEach((row, idx) => {
      expect(row.serialNo).toBe(idx + 1);
      expect(row.serialNoBn).toBeDefined();
      expect(row.badgeTypeLabel).toMatch(/সবুজ|হলুদ|কমলা|লাল/);
    });
  });

  it("permits viewer role to view combined report preview", async () => {
    const payload = await getCombinedReportData(viewerActor);
    expect(payload).toBeDefined();
    expect(payload.readiness).toBeDefined();
    expect(Array.isArray(payload.rows)).toBe(true);
  });

  it("rejects unauthorized actors", async () => {
    const inactiveActor: AuthenticatedActor = {
      id: "inactive-user",
      name: "Inactive User",
      email: "inactive@example.com",
      role: "viewer",
      isActive: false,
    };

    await expect(getCombinedReportData(inactiveActor)).rejects.toThrow();
  });
});
