import { describe, it, expect, vi, beforeEach } from "vitest";
import { POST as pdfPost } from "@/app/api/reports/leadership/pdf/route";
import { POST as xlsxPost } from "@/app/api/reports/leadership/xlsx/route";
import * as authModule from "@/server/authorization";
import * as serviceModule from "@/features/reports/services/combined-report-service";
import * as pdfModule from "@/features/reports/generators/pdf-generator";
import * as excelModule from "@/features/reports/generators/excel-generator";
import { NextRequest } from "next/server";

vi.mock("@/server/authorization", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/server/authorization")>();
  return {
    ...actual,
    requirePermission: vi.fn(),
    requireAuth: vi.fn(),
  };
});
vi.mock("@/features/reports/services/combined-report-service");
vi.mock("@/features/reports/generators/pdf-generator");
vi.mock("@/features/reports/generators/excel-generator");
vi.mock("@/features/reports/services/snapshot-service", () => ({
  recordReportRunAndSnapshot: vi.fn().mockResolvedValue({ id: "run-1" }),
}));

describe("Leadership Report Export Route Handlers", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  const mockActor = {
    id: "admin-1",
    role: "admin" as const,
    name: "Admin User",
    email: "admin@example.com",
    isActive: true,
  };

  const mockPayload = {
    metadata: {
      reportTitle: "আনসার ও ভিডিপি দলের সার্বিক তালিকা",
      eventName: "টেস্ট ইভেন্ট",
      divisionName: "টেস্ট বিভাগ",
      reportDate: "০১/১১/২০২৬",
      generatedAt: new Date().toISOString(),
    },
    readiness: {
      isReady: true,
      canExport: true,
      totalActivePersonnel: 3,
      totalIncludedRows: 3,
      totalUnassignedPersonnel: 0,
      tierCounts: { deputyHead: 1, assistantDeputyHead: 1, groupLeader: 1, groupMember: 0 },
      issues: [],
    },
    rows: [],
  };

  it("pdf handler rejects unauthenticated request with 401", async () => {
    vi.mocked(authModule.requirePermission).mockRejectedValueOnce(
      new authModule.AppAuthError("UNAUTHENTICATED")
    );

    const req = new NextRequest("http://localhost:3000/api/reports/leadership/pdf", {
      method: "POST",
      body: JSON.stringify({ eventName: "test", divisionName: "div", reportDate: "date" }),
    });

    const res = await pdfPost(req);
    expect(res.status).toBe(401);
  });

  it("pdf handler exports PDF with 200 on authorized request", async () => {
    vi.mocked(authModule.requirePermission).mockResolvedValueOnce(mockActor);
    vi.mocked(serviceModule.getLeadershipReportData).mockResolvedValueOnce(mockPayload);
    vi.mocked(pdfModule.renderHtmlToPdf).mockResolvedValueOnce(Buffer.from("mock-pdf"));

    const req = new NextRequest("http://localhost:3000/api/reports/leadership/pdf", {
      method: "POST",
      body: JSON.stringify({
        eventName: "পরীক্ষা অনুষ্ঠান",
        divisionName: "ঢাকা",
        reportDate: "২০২৬-১১-০১",
      }),
    });

    const res = await pdfPost(req);
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toBe("application/pdf");
    expect(res.headers.get("content-disposition")).toContain("leadership-report.pdf");
  });

  it("xlsx handler exports Excel with 200 on authorized request", async () => {
    vi.mocked(authModule.requirePermission).mockResolvedValueOnce(mockActor);
    vi.mocked(serviceModule.getLeadershipReportData).mockResolvedValueOnce(mockPayload);
    vi.mocked(excelModule.generateCombinedReportExcel).mockResolvedValueOnce(Buffer.from("mock-xlsx"));

    const req = new NextRequest("http://localhost:3000/api/reports/leadership/xlsx", {
      method: "POST",
      body: JSON.stringify({
        eventName: "পরীক্ষা অনুষ্ঠান",
        divisionName: "ঢাকা",
        reportDate: "২০২৬-১১-০১",
      }),
    });

    const res = await xlsxPost(req);
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toContain("spreadsheetml.sheet");
    expect(res.headers.get("content-disposition")).toContain("leadership-report.xlsx");
  });
});
