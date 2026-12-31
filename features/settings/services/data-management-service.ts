import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { sql } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/server/db";
import { LOCAL_OWNER } from "@/server/db/bootstrap";
import {
  designations,
  groupMemberships,
  groups,
  importBatches,
  importRows,
  people,
  reportEventSettings,
  reportRuns,
  reportSnapshots,
  user,
} from "@/server/db/schema";
import { getStorageRoot } from "@/server/storage/report-storage";

const backupEnvelopeSchema = z.object({
  format: z.literal("cpds-backup-v1"),
  exportedAt: z.string(),
  data: z.object({
    users: z.array(z.record(z.string(), z.unknown())).optional().default([]),
    designations: z.array(z.record(z.string(), z.unknown())),
    people: z.array(z.record(z.string(), z.unknown())),
    groups: z.array(z.record(z.string(), z.unknown())),
    groupMemberships: z.array(z.record(z.string(), z.unknown())),
    importBatches: z.array(z.record(z.string(), z.unknown())).optional().default([]),
    importRows: z.array(z.record(z.string(), z.unknown())).optional().default([]),
    reportEventSettings: z
      .array(z.record(z.string(), z.unknown()))
      .optional()
      .default([]),
    reportRuns: z.array(z.record(z.string(), z.unknown())).optional().default([]),
    reportSnapshots: z
      .array(z.record(z.string(), z.unknown()))
      .optional()
      .default([]),
  }),
});

export type CpdsBackupEnvelope = z.infer<typeof backupEnvelopeSchema>;

export function getBackupsDir(): string {
  if (process.env.CPDS_BACKUPS_DIR) {
    return path.resolve(process.env.CPDS_BACKUPS_DIR);
  }
  return path.join(os.homedir(), "Documents", "CPDS Backups");
}

function migrateLegacyReportEventRow<T extends Record<string, unknown>>(
  row: T
): T {
  const clone: Record<string, unknown> = { ...row };
  // Older backups stored the venue in `locationName`. That field is retired;
  // move its value into the division field before restoring.
  if (typeof clone.locationName === "string" && clone.locationName.trim()) {
    clone.divisionName = clone.locationName;
  }
  delete clone.locationName;
  if (clone.reportFooter === undefined) {
    clone.reportFooter = "উপ-প্রধান/সহকারী উপ-প্রধান";
  }
  return clone as T;
}

function stripLegacyLocationField<T extends Record<string, unknown>>(row: T): T {
  const clone: Record<string, unknown> = { ...row };
  delete clone.locationName;
  return clone as T;
}

function reviveDates<T extends Record<string, unknown>>(
  row: T,
  dateKeys: readonly string[]
): T {
  const clone: Record<string, unknown> = { ...row };
  for (const key of dateKeys) {
    const val = clone[key];
    if (typeof val === "string" && val.length > 0) {
      clone[key] = new Date(val);
    }
  }
  return clone as T;
}

function chunkArray<T>(items: readonly T[], size = 200): T[][] {
  const chunks: T[][] = [];
  for (let i = 0; i < items.length; i += size) {
    chunks.push(items.slice(i, i + size));
  }
  return chunks;
}

export async function createDatabaseBackupPayload() {
  const [
    userRows,
    designationRows,
    peopleRows,
    groupRows,
    membershipRows,
    batchRows,
    importRowRows,
    eventSettingRows,
    runRows,
    snapshotRows,
  ] = await Promise.all([
    db.select().from(user),
    db.select().from(designations),
    db.select().from(people),
    db.select().from(groups),
    db.select().from(groupMemberships),
    db.select().from(importBatches),
    db.select().from(importRows),
    db.select().from(reportEventSettings),
    db.select().from(reportRuns),
    db.select().from(reportSnapshots),
  ]);

  return {
    format: "cpds-backup-v1" as const,
    exportedAt: new Date().toISOString(),
    counts: {
      people: peopleRows.length,
      groups: groupRows.length,
      groupMemberships: membershipRows.length,
      reportRuns: runRows.length,
    },
    data: {
      users: userRows,
      designations: designationRows,
      people: peopleRows,
      groups: groupRows,
      groupMemberships: membershipRows,
      importBatches: batchRows,
      importRows: importRowRows,
      reportEventSettings: eventSettingRows,
      reportRuns: runRows,
      reportSnapshots: snapshotRows,
    },
  };
}

export async function writeAutomaticSafetyBackup(
  label: "exit" | "pre-restore" | "pre-reset"
): Promise<string | null> {
  try {
    const payload = await createDatabaseBackupPayload();
    if (payload.counts.people === 0 && payload.counts.groups === 0) {
      return null;
    }

    const dir = getBackupsDir();
    await fs.promises.mkdir(dir, { recursive: true });

    const stamp = new Date().toISOString().replace(/[:.]/g, "-");
    const filePath = path.join(dir, `cpds-${label}-${stamp}.cpds-backup.json`);
    await fs.promises.writeFile(
      filePath,
      JSON.stringify(payload),
      "utf-8"
    );

    // Keep the newest 10 automatic backups
    const entries = await fs.promises.readdir(
      /* turbopackIgnore: true */ dir
    );
    const autoFiles = entries
      .filter((name) => name.startsWith("cpds-") && name.endsWith(".cpds-backup.json"))
      .sort()
      .reverse();

    for (const old of autoFiles.slice(10)) {
      await fs.promises
        .unlink(/* turbopackIgnore: true */ path.join(dir, old))
        .catch(() => {});
    }

    return filePath;
  } catch {
    return null;
  }
}

export async function restoreFromBackupJson(rawJson: string): Promise<{
  restoredPeople: number;
  restoredGroups: number;
  restoredReports: number;
  safetyBackupPath: string | null;
}> {
  let parsedJson: unknown;
  try {
    parsedJson = JSON.parse(rawJson);
  } catch {
    throw new Error("ব্যাকআপ ফাইলটি সঠিক JSON ফরম্যাটে নেই।");
  }

  const parsed = backupEnvelopeSchema.safeParse(parsedJson);
  if (!parsed.success) {
    throw new Error("ব্যাকআপ ফাইলের কাঠামো সঠিক নয় বা এটি সমর্থিত সংস্করণ নয়।");
  }

  const safetyBackupPath = await writeAutomaticSafetyBackup("pre-restore");
  const { data } = parsed.data;

  await db.transaction(async (tx) => {
    await tx.execute(sql`
      TRUNCATE TABLE
        "report_snapshots",
        "report_runs",
        "group_memberships",
        "groups",
        "import_rows",
        "import_batches",
        "people",
        "designations",
        "report_event_settings"
      CASCADE
    `);

    await tx
      .insert(user)
      .values({
        id: LOCAL_OWNER.id,
        name: LOCAL_OWNER.name,
        email: LOCAL_OWNER.email,
        emailVerified: true,
        role: "admin",
        isActive: true,
      })
      .onConflictDoNothing();

    for (const u of data.users) {
      const revived = reviveDates(u, ["createdAt", "updatedAt"]);
      await tx
        .insert(user)
        .values(revived as typeof user.$inferInsert)
        .onConflictDoNothing();
    }

    for (const chunk of chunkArray(data.designations)) {
      await tx.insert(designations).values(
        chunk.map(
          (row) =>
            reviveDates(row, [
              "createdAt",
              "updatedAt",
            ]) as typeof designations.$inferInsert
        )
      );
    }

    for (const chunk of chunkArray(data.people)) {
      await tx.insert(people).values(
        chunk.map(
          (row) =>
            reviveDates(row, [
              "createdAt",
              "updatedAt",
            ]) as typeof people.$inferInsert
        )
      );
    }

    for (const chunk of chunkArray(data.groups)) {
      await tx.insert(groups).values(
        chunk.map(
          (row) =>
            reviveDates(row, [
              "createdAt",
              "updatedAt",
            ]) as typeof groups.$inferInsert
        )
      );
    }

    for (const chunk of chunkArray(data.groupMemberships)) {
      await tx.insert(groupMemberships).values(
        chunk.map(
          (row) =>
            reviveDates(row, [
              "joinedAt",
              "leftAt",
              "updatedAt",
            ]) as typeof groupMemberships.$inferInsert
        )
      );
    }

    for (const chunk of chunkArray(data.importBatches)) {
      await tx.insert(importBatches).values(
        chunk.map(
          (row) =>
            reviveDates(row, [
              "createdAt",
              "committedAt",
            ]) as typeof importBatches.$inferInsert
        )
      );
    }

    for (const chunk of chunkArray(data.importRows)) {
      await tx.insert(importRows).values(
        chunk.map(
          (row) =>
            reviveDates(row, ["createdAt"]) as typeof importRows.$inferInsert
        )
      );
    }

    for (const chunk of chunkArray(data.reportEventSettings)) {
      await tx.insert(reportEventSettings).values(
        chunk.map(
          (row) =>
            reviveDates(migrateLegacyReportEventRow(row), [
              "updatedAt",
            ]) as typeof reportEventSettings.$inferInsert
        )
      );
    }

    for (const chunk of chunkArray(data.reportRuns)) {
      await tx.insert(reportRuns).values(
        chunk.map((row) => {
          const revived = reviveDates(stripLegacyLocationField(row), ["createdAt"]);
          return {
            ...(revived as typeof reportRuns.$inferInsert),
            // Clear cached file keys so downloads reproduce from snapshotData
            pdfStorageKey: null,
            xlsxStorageKey: null,
            zipStorageKey: null,
          };
        })
      );
    }

    for (const chunk of chunkArray(data.reportSnapshots)) {
      await tx.insert(reportSnapshots).values(
        chunk.map(
          (row) =>
            reviveDates(row, [
              "createdAt",
            ]) as typeof reportSnapshots.$inferInsert
        )
      );
    }
  });

  return {
    restoredPeople: data.people.length,
    restoredGroups: data.groups.length,
    restoredReports: data.reportRuns.length,
    safetyBackupPath,
  };
}

export async function startNewCycle(): Promise<{
  safetyBackupPath: string | null;
}> {
  const safetyBackupPath = await writeAutomaticSafetyBackup("pre-reset");

  await db.transaction(async (tx) => {
    await tx.execute(sql`
      TRUNCATE TABLE
        "report_snapshots",
        "report_runs",
        "group_memberships",
        "groups",
        "import_rows",
        "import_batches",
        "people"
      CASCADE
    `);
  });

  const reportsDir = getStorageRoot();
  await fs.promises.rm(reportsDir, { recursive: true, force: true }).catch(() => {});

  return { safetyBackupPath };
}
