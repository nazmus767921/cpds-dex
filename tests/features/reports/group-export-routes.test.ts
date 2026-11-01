import { describe, it, expect, vi, beforeEach } from "vitest";
import { POST as singleGroupPdfPost } from "@/app/api/reports/groups/[id]/pdf/route";
import { POST as singleGroupXlsxPost } from "@/app/api/reports/groups/[id]/xlsx/route";
import { POST as allGroupsXlsxPost } from "@/app/api/reports/groups/all/xlsx/route";
import { POST as allGroupsPdfPost } from "@/app/api/reports/groups/all/pdf/route";
import { POST as allGroupsZipPost } from "@/app/api/reports/groups/all/zip/route";
import * as authModule from "@/server/authorization";
import * as serviceModule from "@/features/reports/services/group-report-service";
import * as pdfModule from "@/features/reports/generators/pdf-generator";
import * as excelModule from "@/features/reports/generators/group-excel-generator";
import * as zipModule from "@/features/reports/generators/zip-generator";
import { NextRequest } from "next/server";

vi.mock("@/server/authorization", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/server/authorization")>();
  return {
    ...actual,
    requirePermission: vi.fn(),
    requireAuth: vi.fn(),
  };
});
vi.mock("@/features/reports/services/group-report-service");
vi.mock("@/features/reports/generators/pdf-generator");
vi.mock("@/features/reports/generators/group-excel-generator");
vi.mock("@/features/reports/generators/zip-generator");

describe("Group Export Route Handlers (Phase 7)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  const mockActor: authModule.AuthenticatedActor = {
    id: "admin-1",
    name: "Admin User",
    email: "admin@example.com",
    role: "admin",
    isActive: true,
  };

  const mockSingleGroupPayload = {
    groupId: "group-1",
    groupName: "Group 1",
    exportSlug: "2-nazmus_sakib",
    leader: { id: "l-1", name: "Nazmus Sakib", badgeNo: "16/2" },
    assistantLeader: { id: "a-1", name: "Hasan", badgeNo: "16/50" },
    totalMembers: 1,
    issues: [],
    metadata: {
      eventName: "ওরস",
      divisionName: "মাঠ",
      locationName: "ফরিদপুর",
      reportDate: "০১/১১/২০২৬",
    },
    rows: [],
  };

  const mockAllGroupsPayload = {
    groups: [mockSingleGroupPayload],
    totalGroups: 1,
    totalMembers: 1,
    metadata: mockSingleGroupPayload.metadata,
  };

  it("single group pdf handler rejects unauthenticated request with 401", async () => {
    vi.mocked(authModule.requirePermission).mockRejectedValueOnce(
      new authModule.AppAuthError("UNAUTHENTICATED")
    );

    const req = new NextRequest("http://localhost:3000/api/reports/groups/group-1/pdf", {
      method: "POST",
      body: JSON.stringify({ eventName: "test" }),
    });

    const res = await singleGroupPdfPost(req, { params: Promise.resolve({ id: "group-1" }) });
    expect(res.status).toBe(401);
  });

  it("single group pdf handler produces attachment with exportSlug filename", async () => {
    vi.mocked(authModule.requirePermission).mockResolvedValue(mockActor);
    vi.mocked(serviceModule.getGroupReportData).mockResolvedValue(mockSingleGroupPayload as never);
    vi.mocked(pdfModule.renderHtmlToPdf).mockResolvedValue(Buffer.from("%PDF-1.4 test"));

    const req = new NextRequest("http://localhost:3000/api/reports/groups/group-1/pdf", {
      method: "POST",
      body: JSON.stringify({ eventName: "test" }),
    });

    const res = await singleGroupPdfPost(req, { params: Promise.resolve({ id: "group-1" }) });
    expect(res.status).toBe(200);
    expect(res.headers.get("Content-Type")).toBe("application/pdf");
    expect(res.headers.get("Content-Disposition")).toContain('filename="2-nazmus_sakib.pdf"');
  });

  it("single group xlsx handler produces attachment with exportSlug filename", async () => {
    vi.mocked(authModule.requirePermission).mockResolvedValue(mockActor);
    vi.mocked(serviceModule.getGroupReportData).mockResolvedValue(mockSingleGroupPayload as never);
    vi.mocked(excelModule.generateSingleGroupExcel).mockResolvedValue(Buffer.from("fake-xlsx"));

    const req = new NextRequest("http://localhost:3000/api/reports/groups/group-1/xlsx", {
      method: "POST",
      body: JSON.stringify({ eventName: "test" }),
    });

    const res = await singleGroupXlsxPost(req, { params: Promise.resolve({ id: "group-1" }) });
    expect(res.status).toBe(200);
    expect(res.headers.get("Content-Type")).toBe(
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
    );
    expect(res.headers.get("Content-Disposition")).toContain('filename="2-nazmus_sakib.xlsx"');
  });

  it("handles Bengali exportSlug (e.g. নাজমুস_সাকিব) without ByteString errors in XLSX and PDF", async () => {
    vi.mocked(authModule.requirePermission).mockResolvedValue(mockActor);
    const bengaliPayload = {
      ...mockSingleGroupPayload,
      exportSlug: "নাজমুস_সাকিব",
    };
    vi.mocked(serviceModule.getGroupReportData).mockResolvedValue(bengaliPayload as never);
    vi.mocked(excelModule.generateSingleGroupExcel).mockResolvedValue(Buffer.from("fake-xlsx"));
    vi.mocked(pdfModule.renderHtmlToPdf).mockResolvedValue(Buffer.from("%PDF-1.4 test"));

    // Test XLSX
    const xlsxReq = new NextRequest("http://localhost:3000/api/reports/groups/group-1/xlsx", {
      method: "POST",
      body: JSON.stringify({ eventName: "test" }),
    });
    const xlsxRes = await singleGroupXlsxPost(xlsxReq, { params: Promise.resolve({ id: "group-1" }) });
    expect(xlsxRes.status).toBe(200);
    const xlsxDisp = xlsxRes.headers.get("Content-Disposition");
    expect(xlsxDisp).toBeDefined();
    expect(xlsxDisp).toContain("filename*=");
    expect(xlsxDisp).toContain(encodeURIComponent("নাজমুস_সাকিব.xlsx"));

    // Test PDF
    const pdfReq = new NextRequest("http://localhost:3000/api/reports/groups/group-1/pdf", {
      method: "POST",
      body: JSON.stringify({ eventName: "test" }),
    });
    const pdfRes = await singleGroupPdfPost(pdfReq, { params: Promise.resolve({ id: "group-1" }) });
    expect(pdfRes.status).toBe(200);
    const pdfDisp = pdfRes.headers.get("Content-Disposition");
    expect(pdfDisp).toBeDefined();
    expect(pdfDisp).toContain("filename*=");
    expect(pdfDisp).toContain(encodeURIComponent("নাজমুস_সাকিব.pdf"));
  });

  it("all groups xlsx handler generates consolidated workbook", async () => {
    vi.mocked(authModule.requirePermission).mockResolvedValue(mockActor);
    vi.mocked(serviceModule.getAllGroupsReportData).mockResolvedValue(mockAllGroupsPayload as never);
    vi.mocked(excelModule.generateAllGroupsExcel).mockResolvedValue(Buffer.from("fake-all-xlsx"));

    const req = new NextRequest("http://localhost:3000/api/reports/groups/all/xlsx", {
      method: "POST",
      body: JSON.stringify({ eventName: "test" }),
    });

    const res = await allGroupsXlsxPost(req);
    expect(res.status).toBe(200);
    expect(res.headers.get("Content-Disposition")).toContain('filename="all-groups-roster.xlsx"');
  });

  it("all groups pdf handler generates consolidated multi-group pdf", async () => {
    vi.mocked(authModule.requirePermission).mockResolvedValue(mockActor);
    vi.mocked(serviceModule.getAllGroupsReportData).mockResolvedValue(mockAllGroupsPayload as never);
    vi.mocked(pdfModule.renderHtmlToPdf).mockResolvedValue(Buffer.from("%PDF-1.4 all groups"));

    const req = new NextRequest("http://localhost:3000/api/reports/groups/all/pdf", {
      method: "POST",
      body: JSON.stringify({ eventName: "test" }),
    });

    const res = await allGroupsPdfPost(req);
    expect(res.status).toBe(200);
    expect(res.headers.get("Content-Disposition")).toContain('filename="all-groups-roster.pdf"');
  });

  it("all groups zip handler bundles individual group pdfs into a zip archive", async () => {
    vi.mocked(authModule.requirePermission).mockResolvedValue(mockActor);
    vi.mocked(serviceModule.getAllGroupsReportData).mockResolvedValue(mockAllGroupsPayload as never);
    vi.mocked(pdfModule.renderHtmlToPdf).mockResolvedValue(Buffer.from("%PDF-1.4 single group"));
    vi.mocked(zipModule.createZipArchive).mockResolvedValue(Buffer.from("fake-zip-buffer"));

    const req = new NextRequest("http://localhost:3000/api/reports/groups/all/zip", {
      method: "POST",
      body: JSON.stringify({ eventName: "test" }),
    });

    const res = await allGroupsZipPost(req);
    expect(res.status).toBe(200);
    expect(res.headers.get("Content-Type")).toBe("application/zip");
    expect(res.headers.get("Content-Disposition")).toContain('filename="all-groups-pdf.zip"');
  });
});
