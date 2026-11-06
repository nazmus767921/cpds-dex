import { describe, it, expect, vi, beforeEach } from "vitest";
import {
  createBlankCombinedReportPayload,
  getBlankFormatFilename,
} from "@/features/reports/services/blank-format-service";
import { POST as formatPdfPost, GET as formatPdfGet } from "@/app/api/reports/format/pdf/route";
import { POST as formatXlsxPost, GET as formatXlsxGet } from "@/app/api/reports/format/xlsx/route";
import * as authModule from "@/server/authorization";
import * as eventModule from "@/features/reports/services/report-event-service";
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

vi.mock("@/features/reports/services/report-event-service");
vi.mock("@/features/reports/generators/pdf-generator");
vi.mock("@/features/reports/generators/excel-generator");

describe("Blank Format Service & Routes", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe("createBlankCombinedReportPayload", () => {
    it("creates exactly 18 rows with pre-numbered Bengali serials (১-১৮)", () => {
      const payload = createBlankCombinedReportPayload({
        eventName: "পরীক্ষামূলক অনুষ্ঠান",
        divisionName: "ঢাকা বিভাগ",
        reportDate: "2026-11-06",
      });

      expect(payload.rows).toHaveLength(18);
      expect(payload.rows[0].serialNo).toBe(1);
      expect(payload.rows[0].serialNoBn).toBe("১");
      expect(payload.rows[17].serialNo).toBe(18);
      expect(payload.rows[17].serialNoBn).toBe("১৮");

      // Verify all row data fields are blank
      for (const row of payload.rows) {
        expect(row.name).toBe("");
        expect(row.badgeNoOriginal).toBe("");
        expect(row.ansarId).toBe("");
        expect(row.codeNo).toBe("");
        expect(row.phone).toBe("");
        expect(row.fatherName).toBe("");
        expect(row.motherName).toBe("");
      }

      expect(payload.metadata.eventName).toBe("পরীক্ষামূলক অনুষ্ঠান");
      expect(payload.metadata.divisionName).toBe("ঢাকা বিভাগ");
      expect(payload.readiness.isReady).toBe(true);
      expect(payload.readiness.canExport).toBe(true);
    });

    it("includes blank-format class and increased 23.5px row height in HTML output", async () => {
      const { generateCombinedReportHtml } = await import(
        "@/features/reports/generators/combined-html-template"
      );
      const payload = createBlankCombinedReportPayload({
        eventName: "পরীক্ষামূলক অনুষ্ঠান",
      });

      const html = generateCombinedReportHtml(payload, { isBlankFormat: true });
      expect(html).toContain("blank-format");
      expect(html).toContain(".blank-format .blank-cell {");
      expect(html).toContain("height: 23.5px;");
    });

    it("sets increased 27pt row height in Excel for blank format", async () => {
      const ExcelJS = (await import("exceljs")).default;
      const { populateReportWorksheet } = await import(
        "@/features/reports/generators/report-worksheet-builder"
      );
      const payload = createBlankCombinedReportPayload({
        eventName: "পরীক্ষামূলক অনুষ্ঠান",
      });

      const workbook = new ExcelJS.Workbook();
      const sheet = workbook.addWorksheet("Combined");
      populateReportWorksheet(sheet, payload.rows, payload.metadata, { rowHeight: 27 });

      expect(sheet.getRow(7).height).toBe(27);
      expect(sheet.getRow(8).height).toBe(27);
    });
  });

  describe("getBlankFormatFilename", () => {
    it("generates sanitized event-based filename or fallback", () => {
      expect(getBlankFormatFilename("বার্ষিক সমাবেশ ২০২৬", "pdf")).toBe(
        "বার্ষিক-সমাবেশ-২০২৬-blank-format.pdf"
      );
      expect(getBlankFormatFilename("Special / Event * Test", "xlsx")).toBe(
        "Special---Event---Test-blank-format.xlsx"
      );
      expect(getBlankFormatFilename("", "pdf")).toBe(
        "combined-roster-blank-format.pdf"
      );
      expect(getBlankFormatFilename(undefined, "xlsx")).toBe(
        "combined-roster-blank-format.xlsx"
      );
    });
  });

  describe("Format Route Handlers", () => {
    const mockActor = {
      id: "admin-id",
      name: "Admin",
      email: "admin@test.local",
      role: "admin" as const,
      isActive: true,
    };

    const mockEvent = {
      eventName: "বার্ষিক সমাবেশ",
      divisionName: "ঢাকা বিভাগ",
      reportDate: "2026-11-06",
      departmentBadgePrefix: "১৬/",
      reportFooter: "উপ-প্রধান/সহকারী উপ-প্রধান",
    };

    it("rejects unauthorized request for PDF format", async () => {
      vi.mocked(authModule.requirePermission).mockRejectedValueOnce(
        new authModule.AppAuthError("FORBIDDEN")
      );

      const req = new NextRequest("http://localhost:3000/api/reports/format/pdf", {
        method: "POST",
      });

      const res = await formatPdfPost(req);
      expect(res.status).toBe(403);
    });

    it("generates PDF format attachment successfully via POST", async () => {
      vi.mocked(authModule.requirePermission).mockResolvedValueOnce(mockActor);
      vi.mocked(eventModule.getCurrentReportEvent).mockResolvedValueOnce(mockEvent);
      vi.mocked(pdfModule.renderHtmlToPdf).mockResolvedValueOnce(
        Buffer.from("%PDF-1.4 mock pdf")
      );

      const req = new NextRequest("http://localhost:3000/api/reports/format/pdf", {
        method: "POST",
        body: JSON.stringify({ eventName: "বার্ষিক সমাবেশ" }),
      });

      const res = await formatPdfPost(req);
      expect(res.status).toBe(200);
      expect(res.headers.get("Content-Type")).toBe("application/pdf");
      const disposition = decodeURIComponent(res.headers.get("Content-Disposition") || "");
      expect(disposition).toContain("বার্ষিক-সমাবেশ-blank-format.pdf");
    });

    it("generates XLSX format attachment successfully via GET", async () => {
      vi.mocked(authModule.requirePermission).mockResolvedValueOnce(mockActor);
      vi.mocked(eventModule.getCurrentReportEvent).mockResolvedValueOnce(mockEvent);
      vi.mocked(excelModule.generateCombinedReportExcel).mockResolvedValueOnce(
        Buffer.from("mock excel buffer")
      );

      const req = new NextRequest("http://localhost:3000/api/reports/format/xlsx?eventName=বার্ষিক-সমাবেশ", {
        method: "GET",
      });

      const res = await formatXlsxGet(req);
      expect(res.status).toBe(200);
      expect(res.headers.get("Content-Type")).toBe(
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
      );
      const disposition = decodeURIComponent(res.headers.get("Content-Disposition") || "");
      expect(disposition).toContain("বার্ষিক-সমাবেশ-blank-format.xlsx");
    });
  });
});
