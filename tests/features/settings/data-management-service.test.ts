import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { db } from "@/server/db";
import { people } from "@/server/db/schema";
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
});
