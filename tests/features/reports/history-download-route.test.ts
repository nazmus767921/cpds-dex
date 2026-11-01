import { describe, it, expect, beforeAll, afterAll, vi } from "vitest";
import { NextRequest } from "next/server";
import { GET } from "@/app/api/reports/history/[id]/download/route";
import { db } from "@/server/db";
import { reportRuns, reportSnapshots, user } from "@/server/db/schema";
import { eq } from "drizzle-orm";
import { recordReportRunAndSnapshot } from "@/features/reports/services/snapshot-service";
import * as auth from "@/server/authorization";

describe("GET /api/reports/history/[id]/download", () => {
  let adminUser: typeof user.$inferSelect;
  let testRunId: string;

  beforeAll(async () => {
    const [u] = await db.select().from(user).limit(1);
    if (!u) throw new Error("No user in database");
    adminUser = u;

    const samplePayload = {
      metadata: {
        eventName: "Download Route Test Event",
        divisionName: "Dhaka",
        locationName: "HQ",
        reportDate: "২০২৬-১১-০১",
      },
      readiness: {
        totalActivePersonnel: 0,
        totalIncludedRows: 0,
        unassignedCount: 0,
        tierCounts: { deputyHead: 0, assistantDeputyHeads: 0, groupLeaders: 0, members: 0 },
        issues: [],
      },
      rows: [],
    };

    const run = await recordReportRunAndSnapshot({
      actor: {
        id: adminUser!.id,
        name: adminUser!.name,
        email: adminUser!.email,
        role: "admin",
        isActive: true,
      },
      reportType: "combined",
      metadata: samplePayload.metadata,
      rowCount: 0,
      snapshotData: samplePayload,
      exportIdentifier: "combined",
      initialArtifact: {
        format: "xlsx",
        buffer: Buffer.from("INITIAL-XLSX-DATA"),
      },
    });
    testRunId = run.runId;
  });

  afterAll(async () => {
    if (testRunId) {
      await db.delete(reportSnapshots).where(eq(reportSnapshots.reportRunId, testRunId));
      await db.delete(reportRuns).where(eq(reportRuns.id, testRunId));
    }
    vi.restoreAllMocks();
  });

  it("denies unauthenticated requests", async () => {
    vi.spyOn(auth, "requirePermission").mockRejectedValueOnce(
      new auth.AppAuthError("UNAUTHENTICATED")
    );

    const req = new NextRequest(`http://localhost:3000/api/reports/history/${testRunId}/download?format=xlsx`);
    const res = await GET(req, { params: Promise.resolve({ id: testRunId }) });

    expect(res.status).toBe(401);
  });

  it("streams stored artifact when present", async () => {
    vi.spyOn(auth, "requirePermission").mockResolvedValueOnce({
      id: adminUser.id,
      name: adminUser.name,
      email: adminUser.email,
      role: "admin",
      isActive: true,
    });

    const req = new NextRequest(`http://localhost:3000/api/reports/history/${testRunId}/download?format=xlsx`);
    const res = await GET(req, { params: Promise.resolve({ id: testRunId }) });

    expect(res.status).toBe(200);
    expect(res.headers.get("Content-Type")).toContain("spreadsheetml");
    expect(res.headers.get("Content-Disposition")).toContain("attachment; filename=");
  });

  it("reproduces on demand if requested format is not stored on disk", async () => {
    vi.spyOn(auth, "requirePermission").mockResolvedValueOnce({
      id: adminUser.id,
      name: adminUser.name,
      email: adminUser.email,
      role: "admin",
      isActive: true,
    });

    // Requesting PDF when only XLSX was initially created
    const req = new NextRequest(`http://localhost:3000/api/reports/history/${testRunId}/download?format=pdf`);
    const res = await GET(req, { params: Promise.resolve({ id: testRunId }) });

    expect(res.status).toBe(200);
    expect(res.headers.get("Content-Type")).toBe("application/pdf");
    expect(res.headers.get("Content-Disposition")).toContain('filename="combined-report.pdf"');
  }, 25000);

  it("returns 404 for non-existent report run id", async () => {
    vi.spyOn(auth, "requirePermission").mockResolvedValueOnce({
      id: adminUser.id,
      name: adminUser.name,
      email: adminUser.email,
      role: "admin",
      isActive: true,
    });

    const nonExistentId = "00000000-0000-0000-0000-000000000000";
    const req = new NextRequest(`http://localhost:3000/api/reports/history/${nonExistentId}/download?format=pdf`);
    const res = await GET(req, { params: Promise.resolve({ id: nonExistentId }) });

    expect(res.status).toBe(404);
  });
});
