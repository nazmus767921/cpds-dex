import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { db } from "@/server/db";
import { reportRuns, reportSnapshots, people, user } from "@/server/db/schema";
import { eq } from "drizzle-orm";
import {
  recordReportRunAndSnapshot,
  getReportRunById,
  reproduceReportFromSnapshot,
} from "@/features/reports/services/snapshot-service";
import type { AuthenticatedActor } from "@/server/authorization";
import type { CombinedReportPayload } from "@/domain/reports/types";

describe("snapshot-service", () => {
  let testActor: AuthenticatedActor;
  let testRunId: string;
  let testPersonId: string;

  beforeAll(async () => {
    const [u] = await db.select().from(user).limit(1);
    expect(u).toBeDefined();

    testActor = {
      id: u.id,
      name: u.name,
      email: u.email,
      role: "admin",
      isActive: true,
    };

    const [p] = await db
      .insert(people)
      .values({
        fullName: "Original Snapshot Person",
        ansarId: "SNP-PERSON-001",
        badgeNoOriginal: "99/1",
        status: "active",
      })
      .returning();
    testPersonId = p.id;
  });

  afterAll(async () => {
    if (testRunId) {
      await db.delete(reportSnapshots).where(eq(reportSnapshots.reportRunId, testRunId));
      await db.delete(reportRuns).where(eq(reportRuns.id, testRunId));
    }
    if (testPersonId) {
      await db.delete(people).where(eq(people.id, testPersonId));
    }
  });

  it("persists report run and snapshot, and reproduces report from snapshot data even after person record is modified", async () => {
    const samplePayload: CombinedReportPayload = {
      metadata: {
        eventName: "Snapshot Isolation Event",
        divisionName: "Test Division",
        locationName: "Test Location",
        reportDate: "২০২৬-১১-০১",
        generatedAt: "2026-11-01T08:00:00.000Z",
      },
      readiness: {
        isReady: true,
        canExport: true,
        totalActivePersonnel: 1,
        totalIncludedRows: 1,
        totalUnassignedPersonnel: 0,
        tierCounts: {
          deputyHead: 0,
          assistantDeputyHead: 0,
          groupLeader: 0,
          groupMember: 1,
        },
        issues: [],
      },
      rows: [
        {
          serialNo: 1,
          serialNoBn: "১",
          personId: testPersonId,
          name: "Original Snapshot Person",
          ansarId: "SNP-PERSON-001",
          codeNo: "CODE-1",
          phone: "01700000001",
          badgeNoOriginal: "99/1",
          fatherName: "Father Original",
          motherName: "Mother Original",
          designationNameBn: "সদস্য",
          badgeTypeLabel: "লাল",
          tier: "group_member",
          signature: null,
          reportDate: null,
          remarks: null,
        },
      ],
    };

    // 1. Record report run and snapshot
    const recordResult = await recordReportRunAndSnapshot({
      actor: testActor,
      reportType: "combined",
      metadata: samplePayload.metadata,
      rowCount: 1,
      snapshotData: samplePayload,
      exportIdentifier: "combined",
      notes: "Official Snapshot Test",
      initialArtifact: {
        format: "xlsx",
        buffer: Buffer.from("INITIAL-XLSX-DATA"),
      },
    });

    testRunId = recordResult.runId;
    expect(testRunId).toBeDefined();

    // 2. Fetch run details
    const runDetail = await getReportRunById(testRunId, testActor);
    expect(runDetail).not.toBeNull();
    expect(runDetail.eventName).toBe("Snapshot Isolation Event");
    expect(runDetail.notes).toBe("Official Snapshot Test");
    expect(runDetail.snapshot).toBeDefined();
    expect(runDetail.snapshot.exportIdentifier).toBe("combined");

    // 3. Mutate live person record in database
    await db
      .update(people)
      .set({ fullName: "MODIFIED LIVE PERSON NAME", badgeNoOriginal: "888/99" })
      .where(eq(people.id, testPersonId));

    // 4. Reproduce report from snapshot (requesting XLSX)
    const reproduction = await reproduceReportFromSnapshot(testRunId, "xlsx", testActor);
    expect(reproduction).toBeDefined();
    expect(reproduction.buffer).toBeInstanceOf(Buffer);
    expect(reproduction.contentType).toBe(
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
    );

    // Verify snapshotData retains original name
    const storedSnapshotData = runDetail.snapshot.snapshotData as CombinedReportPayload;
    expect(storedSnapshotData.rows[0].name).toBe("Original Snapshot Person");
    expect(storedSnapshotData.rows[0].badgeNoOriginal).toBe("99/1");
  }, 25000);
});
