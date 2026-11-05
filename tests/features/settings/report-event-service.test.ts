import { describe, it, expect, vi, beforeEach } from "vitest";
import { getTableColumns } from "drizzle-orm";
import { reportEventSettings } from "@/server/db/schema/reports";
import {
  reportEventSettingsSchema,
  defaultReportMetadata,
} from "@/features/reports/schemas/report-export-schema";
import {
  getCurrentReportEvent,
  updateCurrentReportEvent,
} from "@/features/reports/services/report-event-service";
import type { AuthenticatedActor } from "@/server/authorization";

const mockDb = {
  select: vi.fn(),
  insert: vi.fn(),
};

vi.mock("@/server/db", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/server/db")>();
  return {
    ...actual,
    db: {
      ...actual.db,
      select: () => mockDb.select(),
      insert: () => mockDb.insert(),
    } as any,
  };
});

vi.mock("@/features/audit/services/audit-service", () => ({
  recordAuditEvent: vi.fn().mockResolvedValue(undefined),
}));

describe("reportEventSettings Schema & Service - departmentBadgePrefix", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("includes departmentBadgePrefix column on reportEventSettings with default '১৬/'", () => {
    const cols = getTableColumns(reportEventSettings);
    expect(cols.departmentBadgePrefix).toBeDefined();
    expect(cols.departmentBadgePrefix.dataType).toBe("string");
  });

  it("validates and defaults departmentBadgePrefix in reportEventSettingsSchema", () => {
    const parsed = reportEventSettingsSchema.parse({
      eventName: "অনুষ্ঠান",
      divisionName: "মাঠ",
      locationName: "পাক দরবার",
      reportDate: "2026-11-01",
    });
    expect(parsed.departmentBadgePrefix).toBe("১৬/");
    expect(defaultReportMetadata.departmentBadgePrefix).toBe("১৬/");
  });

  it("getCurrentReportEvent returns default departmentBadgePrefix when no record in DB", async () => {
    mockDb.select.mockReturnValue({
      from: () => ({
        where: () => ({
          limit: () => Promise.resolve([]),
        }),
      }),
    });

    const res = await getCurrentReportEvent();
    expect(res.departmentBadgePrefix).toBe("১৬/");
  });

  it("getCurrentReportEvent returns existing departmentBadgePrefix from DB", async () => {
    mockDb.select.mockReturnValue({
      from: () => ({
        where: () => ({
          limit: () =>
            Promise.resolve([
              {
                id: "current",
                eventName: "ওরস ২০২৬",
                divisionName: "খানায়ে তাবারক",
                locationName: "দরবার",
                reportDate: "2026-11-01",
                departmentBadgePrefix: "১৭/",
                notes: null,
                updatedById: "user-1",
                updatedAt: new Date(),
              },
            ]),
        }),
      }),
    });

    const res = await getCurrentReportEvent();
    expect(res.departmentBadgePrefix).toBe("১৭/");
  });

  it("updateCurrentReportEvent updates departmentBadgePrefix", async () => {
    mockDb.select.mockReturnValue({
      from: () => ({
        where: () => ({
          limit: () =>
            Promise.resolve([
              {
                id: "current",
                eventName: "ওরস ২০২৬",
                divisionName: "খানায়ে তাবারক",
                locationName: "দরবার",
                reportDate: "2026-11-01",
                departmentBadgePrefix: "১৬/",
              },
            ]),
        }),
      }),
    });

    const onConflictDoUpdate = vi.fn().mockResolvedValue(undefined);
    const values = vi.fn().mockReturnValue({ onConflictDoUpdate });
    mockDb.insert.mockReturnValue({ values });

    const adminActor: AuthenticatedActor = {
      id: "admin-1",
      name: "Admin",
      email: "admin@cpds.local",
      role: "admin",
      isActive: true,
    };

    const updated = await updateCurrentReportEvent(adminActor, {
      eventName: "ওরস ২০২৬",
      divisionName: "খানায়ে তাবারক",
      locationName: "দরবার",
      reportDate: "2026-11-01",
      departmentBadgePrefix: "১৮/",
    });

    expect(updated.departmentBadgePrefix).toBe("১৮/");
    expect(values).toHaveBeenCalledWith(
      expect.objectContaining({
        departmentBadgePrefix: "১৮/",
      })
    );
  });

  it("validates, defaults, and persists configurable reportTitle", async () => {
    const cols = getTableColumns(reportEventSettings);
    expect(cols.reportTitle).toBeDefined();

    const parsed = reportEventSettingsSchema.parse({
      eventName: "অনুষ্ঠান",
      divisionName: "মাঠ",
      locationName: "পাক দরবার",
      reportDate: "2026-11-01",
    });
    expect(parsed.reportTitle).toBe("বিভাগীয় আনসার ডিভিশনের ব্যাজ বিতরণের নামীয় তালিকা");
    expect(defaultReportMetadata.reportTitle).toBe("বিভাগীয় আনসার ডিভিশনের ব্যাজ বিতরণের নামীয় তালিকা");

    const onConflictDoUpdate = vi.fn().mockResolvedValue(undefined);
    const values = vi.fn().mockReturnValue({ onConflictDoUpdate });
    mockDb.select.mockReturnValue({
      from: () => ({
        where: () => ({
          limit: () => Promise.resolve([]),
        }),
      }),
    });
    mockDb.insert.mockReturnValue({ values });

    const adminActor: AuthenticatedActor = {
      id: "admin-1",
      name: "Admin",
      email: "admin@cpds.local",
      role: "admin",
      isActive: true,
    };

    const updated = await updateCurrentReportEvent(adminActor, {
      reportTitle: "বিশেষ নিরাপত্তা স্কোয়াড তালিকা",
      eventName: "ওরস ২০২৬",
      divisionName: "খানায়ে তাবারক",
      locationName: "দরবার",
      reportDate: "2026-11-01",
      departmentBadgePrefix: "১৬/",
    });

    expect(updated.reportTitle).toBe("বিশেষ নিরাপত্তা স্কোয়াড তালিকা");
    expect(values).toHaveBeenCalledWith(
      expect.objectContaining({
        reportTitle: "বিশেষ নিরাপত্তা স্কোয়াড তালিকা",
      })
    );
  });
});
