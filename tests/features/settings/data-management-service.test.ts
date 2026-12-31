import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { db } from "@/server/db";
import { people, reportEventSettings } from "@/server/db/schema";
import {
  createDatabaseBackupPayload,
  restoreFromBackupJson,
  startNewCycle,
} from "@/features/settings/services/data-management-service";

describe("data-management-service (offline backup, restore, and new cycle)", () => {
  it("exports, resets for a new cycle, and restores people records cleanly", async () => {
    const tempBackups = fs.mkdtempSync(
      path.join(os.tmpdir(), "cpds-backups-test-")
    );
    process.env.CPDS_BACKUPS_DIR = tempBackups;

    try {
      await db.insert(people).values({
        fullName: "মোঃ রফিকুল ইসলাম",
        ansarId: "BACKUP-TEST-001",
        badgeNoOriginal: "১৬/১",
        badgeSortKey: "000016/000001",
        status: "active",
      });

      const backup = await createDatabaseBackupPayload();
      expect(backup.format).toBe("cpds-backup-v1");
      expect(backup.counts.people).toBeGreaterThanOrEqual(1);

      const cycleRes = await startNewCycle();
      expect(cycleRes.safetyBackupPath).toBeTruthy();

      const afterReset = await db.select().from(people);
      expect(afterReset.length).toBe(0);

      const restoreRes = await restoreFromBackupJson(JSON.stringify(backup));
      expect(restoreRes.restoredPeople).toBe(backup.counts.people);

      const afterRestore = await db.select().from(people);
      expect(afterRestore.some((p) => p.ansarId === "BACKUP-TEST-001")).toBe(
        true
      );
    } finally {
      fs.rmSync(tempBackups, { recursive: true, force: true });
      delete process.env.CPDS_BACKUPS_DIR;
    }
  });

  it("migrates legacy locationName into divisionName on restore", async () => {
    const tempBackups = fs.mkdtempSync(
      path.join(os.tmpdir(), "cpds-backups-legacy-test-")
    );
    process.env.CPDS_BACKUPS_DIR = tempBackups;

    try {
      const legacyBackup = {
        format: "cpds-backup-v1",
        exportedAt: new Date().toISOString(),
        data: {
          users: [],
          designations: [],
          people: [],
          groups: [],
          groupMemberships: [],
          importBatches: [],
          importRows: [],
          reportEventSettings: [
            {
              id: "current",
              reportTitle:
                "বিভাগীয় আনসার ডিভিশনের ব্যাজ বিতরণের নামীয় তালিকা",
              eventName: "জলসায়ে ওরস পাক-এ-শাহ চন্দ্রপুরী - ২০২৬",
              divisionName: "বিভাগীয় আনসার ডিভিশন",
              locationName: "খানায়ে তাবারক পরিবেশন মাঠ",
              reportDate: "২০২৬",
              departmentBadgePrefix: "১৬/",
              notes: null,
              updatedById: null,
              updatedAt: new Date().toISOString(),
            },
          ],
          reportRuns: [],
          reportSnapshots: [],
        },
      };

      await restoreFromBackupJson(JSON.stringify(legacyBackup));

      const [setting] = await db.select().from(reportEventSettings);
      expect(setting.divisionName).toBe("খানায়ে তাবারক পরিবেশন মাঠ");
      expect(Object.keys(setting)).not.toContain("locationName");
    } finally {
      fs.rmSync(tempBackups, { recursive: true, force: true });
      delete process.env.CPDS_BACKUPS_DIR;
    }
  });

  it("handles user email conflicts and >200 people rows via chunked inserts on restore", async () => {
    const tempBackups = fs.mkdtempSync(
      path.join(os.tmpdir(), "cpds-backups-chunk-test-")
    );
    process.env.CPDS_BACKUPS_DIR = tempBackups;

    try {
      const now = new Date().toISOString();
      const manyPeople = Array.from({ length: 250 }, (_, idx) => ({
        id: crypto.randomUUID(),
        fullName: `সদস্য ${idx + 1}`,
        ansarId: `CHUNK-TEST-${idx + 1}`,
        codeNo: null,
        phone: null,
        badgeNoOriginal: `১৬/${idx + 1}`,
        badgeSortKey: `00000016:/:${String(idx + 1).padStart(8, "0")}`,
        fatherName: null,
        motherName: null,
        designationId: null,
        status: "active",
        createdById: "local-owner",
        updatedById: "local-owner",
        createdAt: now,
        updatedAt: now,
      }));

      const backup = {
        format: "cpds-backup-v1",
        exportedAt: now,
        data: {
          users: [
            {
              id: "legacy-owner-id",
              name: "Legacy Owner",
              email: "owner@cpds.local",
              emailVerified: true,
              image: null,
              role: "admin",
              isActive: true,
              createdAt: now,
              updatedAt: now,
            },
          ],
          designations: [],
          people: manyPeople,
          groups: [],
          groupMemberships: [],
          importBatches: [],
          importRows: [],
          reportEventSettings: [],
          reportRuns: [],
          reportSnapshots: [],
        },
      };

      const res = await restoreFromBackupJson(JSON.stringify(backup));
      expect(res.restoredPeople).toBe(250);

      const afterRestore = await db.select().from(people);
      expect(afterRestore.length).toBe(250);
    } finally {
      fs.rmSync(tempBackups, { recursive: true, force: true });
      delete process.env.CPDS_BACKUPS_DIR;
    }
  });
});
