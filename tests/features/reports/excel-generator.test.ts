import { describe, it, expect } from "vitest";
import ExcelJS from "exceljs";
import { generateCombinedReportExcel } from "@/features/reports/generators/excel-generator";
import type { CombinedReportPayload, CombinedReportRow } from "@/domain/reports/types";

describe("ExcelJS Combined Report Worksheet Generator", () => {
  const createSampleRow = (serialNo: number): CombinedReportRow => ({
    serialNo,
    serialNoBn: serialNo.toLocaleString("bn-BD"),
    badgeNoOriginal: `১৬/${serialNo}`,
    badgeTypeLabel: "কমলা",
    tier: "group_leader",
    personId: `person-${serialNo}`,
    name: `নাম ${serialNo}`,
    ansarId: `ANSAR-${serialNo}`,
    codeNo: `CODE-${serialNo}`,
    phone: "01700000000",
    fatherName: `পিতা ${serialNo}`,
    motherName: `মাতা ${serialNo}`,
    designationNameBn: "গ্রুপ লিডার",
    signature: null,
    reportDate: null,
    remarks: null,
  });

  const samplePayload: CombinedReportPayload = {
    metadata: {
      eventName: "জলসায়ে ওরস পাক-এ-শাহ চন্দ্রপুরী - ২০২৬",
      divisionName: "খানায়ে তাবারক পরিবেশন মাঠ",
      locationName: "পাক দরবার শরীফ",
      reportDate: "০১/১১/২০২৬",
      generatedAt: "2026-11-01T00:00:00.000Z",
    },
    readiness: {
      isReady: true,
      canExport: true,
      totalActivePersonnel: 5,
      totalIncludedRows: 5,
      totalUnassignedPersonnel: 0,
      tierCounts: {
        deputyHead: 0,
        assistantDeputyHead: 0,
        groupLeader: 5,
        groupMember: 0,
      },
      issues: [],
    },
    rows: Array.from({ length: 5 }, (_, i) => createSampleRow(i + 1)),
  };

  it("builds a workbook with a 'Combined' sheet, merged headers, and structured rows", async () => {
    const excelBuffer = await generateCombinedReportExcel(samplePayload);

    expect(excelBuffer).toBeDefined();
    expect(Buffer.isBuffer(excelBuffer)).toBe(true);

    const workbook = new ExcelJS.Workbook();
    // In exceljs, load from buffer using load() or xlsx.load()
    await workbook.xlsx.load(
      excelBuffer as unknown as Parameters<typeof workbook.xlsx.load>[0]
    );

    const sheet = workbook.getWorksheet("Combined");
    expect(sheet).toBeDefined();
    if (!sheet) return;

    // Check header invocations and metadata in early rows
    const row1 = sheet.getRow(1);
    expect(row1.getCell(1).value).toContain("ইয়া আল্লাহ্!");

    const row2 = sheet.getRow(2);
    expect(row2.getCell(1).value).toContain("বিভাগীয় আনসার ডিভিশনের ব্যাজ বিতরণের নামীয় তালিকা");

    const row3 = sheet.getRow(3);
    expect(row3.getCell(1).value).toContain("জলসায়ে ওরস পাক-এ-শাহ চন্দ্রপুরী - ২০২৬");

    // Table headers in rows 5 and 6
    const headerRow5 = sheet.getRow(5);
    expect(headerRow5.getCell(1).value).toBe("ক্র. নং");
    expect(headerRow5.getCell(2).value).toBe("ব্যাজ নং");
    expect(headerRow5.getCell(3).value).toBe("আইডি নং");
    expect(headerRow5.getCell(4).value).toBe("নাম");
    expect(headerRow5.getCell(5).value).toBe("মাতা");
    expect(headerRow5.getCell(6).value).toBe("স্বাক্ষর");
    expect(headerRow5.getCell(7).value).toBe("মন্তব্য");

    const headerRow6 = sheet.getRow(6);
    expect(headerRow6.getCell(2).value).toBe("ধরন");
    expect(headerRow6.getCell(3).value).toBe("কোড নং");
    expect(headerRow6.getCell(4).value).toBe("মোবাইল নং");
    expect(headerRow6.getCell(5).value).toBe("পিতা");
    expect(headerRow6.getCell(6).value).toBe("তারিখ");

    // Data rows: for 5 records, rows 7 to 16 (2 rows per record)
    const person1RowUpper = sheet.getRow(7);
    expect(person1RowUpper.getCell(1).value).toBe("১");
    expect(person1RowUpper.getCell(2).value).toBe("১৬/1");
    expect(person1RowUpper.getCell(4).value).toBe("নাম 1");

    const person1RowLower = sheet.getRow(8);
    expect(person1RowLower.getCell(2).value).toBe("কমলা");
    expect(person1RowLower.getCell(4).value).toBe("01700-000 000");

    // Verify blank cells for signature & remarks
    expect(person1RowUpper.getCell(6).value).toBeNull();
    expect(person1RowUpper.getCell(7).value).toBeNull();
  });

  it("renders custom reportTitle into Row 2 of Excel", async () => {
    const customPayload: CombinedReportPayload = {
      ...samplePayload,
      metadata: {
        ...samplePayload.metadata,
        reportTitle: "বিশেষ ব্যাজ বিতরণ সংক্রান্ত তালিকা",
      },
    };

    const excelBuffer = await generateCombinedReportExcel(customPayload);
    const workbook = new ExcelJS.Workbook();
    await workbook.xlsx.load(
      excelBuffer as unknown as Parameters<typeof workbook.xlsx.load>[0]
    );
    const sheet = workbook.getWorksheet("Combined");
    const row2 = sheet!.getRow(2);
    expect(row2.getCell(1).value).toBe("বিশেষ ব্যাজ বিতরণ সংক্রান্ত তালিকা");
  });
});
