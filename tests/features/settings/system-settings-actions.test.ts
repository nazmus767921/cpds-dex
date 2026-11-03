import { describe, it, expect, vi, beforeEach } from "vitest";
import {
  getSystemSettingsAction,
  updateSystemSettingsAction,
  getPrefixCountAction,
  batchSyncPrefixAction,
} from "@/features/settings/actions/system-settings-actions";

vi.mock("next/cache", () => ({
  revalidatePath: vi.fn(),
}));

vi.mock("@/server/auth", () => ({
  getCurrentActor: vi.fn(),
}));

vi.mock("@/features/reports/services/report-event-service", () => ({
  getCurrentReportEvent: vi.fn().mockResolvedValue({
    eventName: "ইভেন্ট",
    divisionName: "ডিভিশন",
    locationName: "মাঠ",
    reportDate: "2026-11-01",
    departmentBadgePrefix: "১৬/",
  }),
  updateCurrentReportEvent: vi.fn().mockResolvedValue({
    eventName: "ইভেন্ট",
    divisionName: "ডিভিশন",
    locationName: "মাঠ",
    reportDate: "2026-11-01",
    departmentBadgePrefix: "১৭/",
  }),
}));

vi.mock("@/features/settings/services/batch-prefix-sync-service", () => ({
  getPrefixMemberCount: vi.fn().mockResolvedValue(15),
  batchSyncDepartmentBadgePrefix: vi.fn().mockResolvedValue({
    scannedCount: 15,
    updatedCount: 15,
  }),
}));

describe("system-settings-actions", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("denies access if unauthenticated or not admin", async () => {
    const { getCurrentActor } = await import("@/server/auth");
    (getCurrentActor as any).mockResolvedValue(null);

    const res = await getSystemSettingsAction();
    expect(res.success).toBe(false);
  });

  it("allows admin to get settings and perform batch sync", async () => {
    const { getCurrentActor } = await import("@/server/auth");
    (getCurrentActor as any).mockResolvedValue({
      id: "admin-1",
      role: "admin",
      isActive: true,
    });

    const getRes = await getSystemSettingsAction();
    expect(getRes.success).toBe(true);
    if (getRes.success) {
      expect(getRes.data.departmentBadgePrefix).toBe("১৬/");
    }

    const countRes = await getPrefixCountAction("১৬/");
    expect(countRes.success).toBe(true);
    if (countRes.success) {
      expect(countRes.data).toBe(15);
    }

    const syncRes = await batchSyncPrefixAction("১৬/", "১৭/");
    expect(syncRes.success).toBe(true);
    if (syncRes.success) {
      expect(syncRes.data.updatedCount).toBe(15);
    }
  });
});
