import { describe, it, expect, vi, beforeEach } from "vitest";
import {
  getPrefixMemberCount,
  batchSyncDepartmentBadgePrefix,
} from "@/features/settings/services/batch-prefix-sync-service";
import type { AuthenticatedActor } from "@/server/authorization";

const mockDb = {
  select: vi.fn(),
  update: vi.fn(),
  transaction: vi.fn(),
};

vi.mock("@/server/db", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/server/db")>();
  return {
    ...actual,
    db: {
      ...actual.db,
      select: () => mockDb.select(),
      update: () => mockDb.update(),
      transaction: (cb: any) => cb({
        select: () => mockDb.select(),
        update: () => mockDb.update(),
      }),
    } as any,
  };
});

const mockRecordAudit = vi.fn().mockResolvedValue(undefined);
vi.mock("@/features/audit/services/audit-service", () => ({
  recordAuditEvent: (...args: any[]) => mockRecordAudit(...args),
}));

describe("batch-prefix-sync-service", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  const adminActor: AuthenticatedActor = {
    id: "admin-1",
    name: "Admin User",
    email: "admin@cpds.local",
    role: "admin",
    isActive: true,
  };

  const editorActor: AuthenticatedActor = {
    id: "editor-1",
    name: "Editor User",
    email: "editor@cpds.local",
    role: "editor",
    isActive: true,
  };

  it("throws permission error if actor does not have settings:manage", async () => {
    await expect(
      batchSyncDepartmentBadgePrefix(editorActor, {
        oldPrefix: "১৬/",
        newPrefix: "১৭/",
      })
    ).rejects.toThrow();
  });

  it("counts members matching a specific prefix across Bengali/English digits and leading whitespace", async () => {
    mockDb.select.mockReturnValue({
      from: () => ({
        where: () =>
          Promise.resolve([
            { badgeNoOriginal: "১৬/১" },
            { badgeNoOriginal: "16/2" },
            { badgeNoOriginal: " ১৬/৩" },
            { badgeNoOriginal: "১৭/১" },
            { badgeNoOriginal: null },
          ]),
      }),
    });

    const count = await getPrefixMemberCount("১৬/");
    expect(count).toBe(3);
  });

  it("safely re-prefixes members matching oldPrefix across digit scripts and updates badgeSortKey", async () => {
    const peopleRows = [
      { id: "p1", badgeNoOriginal: "১৬/১" },
      { id: "p2", badgeNoOriginal: "16/24" },
      { id: "p3", badgeNoOriginal: " ১৬/৫" },
      { id: "p4", badgeNoOriginal: "১৭/৯" },
    ];

    mockDb.select.mockReturnValue({
      from: () => ({
        where: () => Promise.resolve(peopleRows),
      }),
    });

    const setFn = vi.fn().mockReturnValue({
      where: vi.fn().mockResolvedValue(undefined),
    });
    mockDb.update.mockReturnValue({ set: setFn });

    const result = await batchSyncDepartmentBadgePrefix(adminActor, {
      oldPrefix: "১৬/",
      newPrefix: "১৭/",
    });

    expect(result.scannedCount).toBe(3);
    expect(result.updatedCount).toBe(3);

    expect(setFn).toHaveBeenCalledTimes(3);
    expect(setFn).toHaveBeenNthCalledWith(
      1,
      expect.objectContaining({
        badgeNoOriginal: "১৭/১",
      })
    );
    expect(setFn).toHaveBeenNthCalledWith(
      2,
      expect.objectContaining({
        badgeNoOriginal: "১৭/24",
      })
    );
    expect(setFn).toHaveBeenNthCalledWith(
      3,
      expect.objectContaining({
        badgeNoOriginal: "১৭/৫",
      })
    );

    expect(mockRecordAudit).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({
        action: "person.batch_prefix_sync",
        actorUserId: "admin-1",
      })
    );
  });

  it("normalizes ASCII prefix badges to Bengali while skipping badges already using target prefix", async () => {
    const peopleRows = [
      { id: "p1", badgeNoOriginal: "16/1" },
      { id: "p2", badgeNoOriginal: "১৬/2" },
    ];

    mockDb.select.mockReturnValue({
      from: () => ({
        where: () => Promise.resolve(peopleRows),
      }),
    });

    const setFn = vi.fn().mockReturnValue({
      where: vi.fn().mockResolvedValue(undefined),
    });
    mockDb.update.mockReturnValue({ set: setFn });

    const result = await batchSyncDepartmentBadgePrefix(adminActor, {
      oldPrefix: "16/",
      newPrefix: "১৬/",
    });

    expect(result.scannedCount).toBe(2);
    expect(result.updatedCount).toBe(1);
    expect(setFn).toHaveBeenCalledTimes(1);
    expect(setFn).toHaveBeenCalledWith(
      expect.objectContaining({
        badgeNoOriginal: "১৬/1",
      })
    );
  });
});
