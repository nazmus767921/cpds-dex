import { describe, it, expect } from "vitest";
import ExcelJS from "exceljs";
import { parseExcelToCsvString } from "@/domain/imports/excel-parser";

describe("domain/imports/excel-parser", () => {
  it("converts an Excel workbook to a valid CSV string preserving leading zeros and Bengali text", async () => {
    const workbook = new ExcelJS.Workbook();
    const worksheet = workbook.addWorksheet("Roster");

    worksheet.addRow(["নাম", "আইডি নং", "কার্ড নং", "মোবাইল নং", "ব্যাজ"]);
    worksheet.addRow([
      "মোঃ রফিকুল ইসলাম",
      "001234",
      "045",
      "01711223344",
      "১৬/১",
    ]);
    worksheet.addRow([
      'নাজমুল হক "লিডার"',
      "005678",
      "046",
      "01822334455",
      "১৬/২",
    ]);

    const buffer = await workbook.xlsx.writeBuffer();
    const csv = await parseExcelToCsvString(buffer);

    expect(csv).toContain("নাম,আইডি নং,কার্ড নং,মোবাইল নং,ব্যাজ");
    expect(csv).toContain("মোঃ রফিকুল ইসলাম,001234,045,01711223344,১৬/১");
    // Escaped quote
    expect(csv).toContain('"নাজমুল হক ""লিডার""",005678,046,01822334455,১৬/২');
  });

  it("handles commas in cell values with RFC 4180 quotes", async () => {
    const workbook = new ExcelJS.Workbook();
    const worksheet = workbook.addWorksheet("Data");

    worksheet.addRow(["নাম", "মন্তব্য"]);
    worksheet.addRow(["রহিম, মিয়া", "খুব ভালো, দায়িত্বশীল"]);

    const buffer = await workbook.xlsx.writeBuffer();
    const csv = await parseExcelToCsvString(buffer);

    expect(csv).toContain('"রহিম, মিয়া","খুব ভালো, দায়িত্বশীল"');
  });

  it("returns an empty string when worksheet is empty", async () => {
    const workbook = new ExcelJS.Workbook();
    const buffer = await workbook.xlsx.writeBuffer();
    const csv = await parseExcelToCsvString(buffer);

    expect(csv).toBe("");
  });
});
