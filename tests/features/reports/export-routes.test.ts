import { describe, it, expect, vi, beforeEach } from "vitest";
import { POST as pdfPost } from "@/app/api/reports/combined/pdf/route";
import { POST as xlsxPost } from "@/app/api/reports/combined/xlsx/route";
import * as authModule from "@/server/authorization";
import * as serviceModule from "@/features/reports/services/combined-report-service";
import * as pdfModule from "@/features/reports/generators/pdf-generator";
import * as excelModule from "@/features/reports/generators/excel-generator";
import type { CombinedReportPayload } from "@/domain/reports/types";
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

describe("Combined Report Export Route Handlers", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  const mockPayload = {
    metadata: {
      eventName: "টেস্ট ইভেন্ট",
      divisionName: "টেস্ট বিভাগ",
      locationName: "টেস্ট লোকেশন",
      reportDate: "০১/১১/২০২৬",
      generatedAt: new Date().toISOString(),
    },
    readiness: {
      isReady: true,
      canExport: true,
      totalActivePersonnel: 1,
      totalIncludedRows: 1,
      totalUnassignedPersonnel: 0,
      tierCounts: { deputyHead: 1, assistantDeputyHead: 0, groupLeader: 0, groupMember: 0 },
      issues: [],
    },
    rows: [],
  };

  it("pdf handler rejects unauthenticated request with 401", async () => {
    vi.mocked(authModule.requirePermission).mockRejectedValueOnce(
      new authModule.AppAuthError("UNAUTHENTICATED")
    );

    const req = new NextRequest("http://localhost:3000/api/reports/combined/pdf", {
      method: "POST",
      body: JSON.stringify({ eventName: "test", divisionName: "div", reportDate: "date" }),
    });

    const res = await pdfPost(req);
    expect(res.status).toBe(401);
  });

  it("pdf handler returns 200 and pdf stream when authorized", async () => {
    vi.mocked(authModule.requirePermission).mockResolvedValueOnce({
      id: "admin-1",
      name: "Admin",
      email: "admin@cpds.local",
      role: "admin",
      isActive: true,
    });

    vi.mocked(serviceModule.getCombinedReportData).mockResolvedValueOnce(
      mockPayload as unknown as CombinedReportPayload
    );
    vi.mocked(pdfModule.renderHtmlToPdf).mockResolvedValueOnce(Buffer.from("%PDF-mock"));

    const req = new NextRequest("http://localhost:3000/api/reports/combined/pdf", {
      method: "POST",
      body: JSON.stringify({
        eventName: "কাস্টম ইভেন্ট",
        divisionName: "কাস্টম বিভাগ",
        reportDate: "০১/১১/২০২৬",
      }),
    });

    const res = await pdfPost(req);
    expect(res.status).toBe(200);
    expect(res.headers.get("Content-Type")).toBe("application/pdf");
    expect(res.headers.get("Content-Disposition")).toContain('filename="combined-report.pdf"');
  });

  it("xlsx handler returns 200 and spreadsheet stream when authorized", async () => {
    vi.mocked(authModule.requirePermission).mockResolvedValueOnce({
      id: "editor-1",
      name: "Editor",
      email: "editor@cpds.local",
      role: "editor",
      isActive: true,
    });

    vi.mocked(serviceModule.getCombinedReportData).mockResolvedValueOnce(
      mockPayload as unknown as CombinedReportPayload
    );
    vi.mocked(excelModule.generateCombinedReportExcel).mockResolvedValueOnce(Buffer.from("PK-mock"));

    const req = new NextRequest("http://localhost:3000/api/reports/combined/xlsx", {
      method: "POST",
      body: JSON.stringify({
        eventName: "কাস্টম ইভেন্ট",
        divisionName: "কাস্টম বিভাগ",
        reportDate: "০১/১১/২০২৬",
      }),
    });

    const res = await xlsxPost(req);
    expect(res.status).toBe(200);
    expect(res.headers.get("Content-Type")).toBe(
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
    );
    expect(res.headers.get("Content-Disposition")).toContain('filename="combined-report.xlsx"');
  });
});
