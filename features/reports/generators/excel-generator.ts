import ExcelJS from "exceljs";
import type { CombinedReportPayload } from "@/domain/reports/types";
import { formatBangladeshiPhone } from "@/domain/people/phone";
import { DEFAULT_REPORT_TITLE } from "../schemas/report-export-schema";

const thinBorder: Partial<ExcelJS.Borders> = {
  top: { style: "thin", color: { argb: "FF000000" } },
  left: { style: "thin", color: { argb: "FF000000" } },
  bottom: { style: "thin", color: { argb: "FF000000" } },
  right: { style: "thin", color: { argb: "FF000000" } },
};

const centerAlignment: Partial<ExcelJS.Alignment> = {
  vertical: "middle",
  horizontal: "center",
  wrapText: true,
};

export async function generateCombinedReportExcel(
  payload: CombinedReportPayload
): Promise<Buffer> {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = "CPDS";
  workbook.lastModifiedBy = "CPDS";
  workbook.created = new Date();
  workbook.modified = new Date();

  const sheet = workbook.addWorksheet("Combined", {
    pageSetup: {
      paperSize: 9, // A4
      orientation: "portrait",
      fitToPage: true,
      fitToWidth: 1,
      fitToHeight: 0,
      margins: {
        left: 0.4,
        right: 0.4,
        top: 0.5,
        bottom: 0.5,
        header: 0.2,
        footer: 0.2,
      },
    },
  });

  // 7 columns matching the reference table
  sheet.columns = [
    { key: "serial", width: 9 }, // Col A: ক্র. নং
    { key: "badge", width: 14 }, // Col B: ব্যাজ নং / ধরন
    { key: "id", width: 20 }, // Col C: আইডি নং / কোড নং
    { key: "name", width: 26 }, // Col D: নাম / মোবাইল নং
    { key: "parents", width: 24 }, // Col E: মাতা / পিতা
    { key: "sign", width: 16 }, // Col F: স্বাক্ষর / তারিখ
    { key: "remarks", width: 14 }, // Col G: মন্তব্য
  ];

  const {
    reportTitle = DEFAULT_REPORT_TITLE,
    eventName,
    divisionName,
    reportDate,
  } = payload.metadata;

  // Row 1: Invocations
  const row1 = sheet.getRow(1);
  row1.height = 24;
  sheet.mergeCells("A1:G1");
  row1.getCell(1).value =
    "ইয়া আল্লাহ্!                        ইয়া রাহমানু!!                        ইয়া রাহীম!!!";
  row1.getCell(1).font = { name: "Bornomala", size: 11, bold: true };
  row1.getCell(1).alignment = centerAlignment;

  // Row 2: Document Title
  const row2 = sheet.getRow(2);
  row2.height = 28;
  sheet.mergeCells("A2:G2");
  row2.getCell(1).value = reportTitle || DEFAULT_REPORT_TITLE;
  row2.getCell(1).font = { name: "Bornomala", size: 14, bold: true };
  row2.getCell(1).alignment = centerAlignment;

  // Row 3: Event & Division & Date
  const row3 = sheet.getRow(3);
  row3.height = 22;
  sheet.mergeCells("A3:G3");
  row3.getCell(1).value = `অনুষ্ঠানের নামঃ ${eventName}   |   বিভাগঃ ${divisionName}   |   তারিখঃ ${reportDate}`;
  row3.getCell(1).font = { name: "Bornomala", size: 10.5, bold: true };
  row3.getCell(1).alignment = centerAlignment;

  // Row 4: Empty spacing row
  sheet.getRow(4).height = 10;

  // Table Headers: Row 5 (Upper) & Row 6 (Lower)
  const headerRow5 = sheet.getRow(5);
  const headerRow6 = sheet.getRow(6);
  headerRow5.height = 22;
  headerRow6.height = 22;

  headerRow5.getCell(1).value = "ক্র. নং";
  headerRow5.getCell(2).value = "ব্যাজ নং";
  headerRow5.getCell(3).value = "আইডি নং";
  headerRow5.getCell(4).value = "নাম";
  headerRow5.getCell(5).value = "মাতা";
  headerRow5.getCell(6).value = "স্বাক্ষর";
  headerRow5.getCell(7).value = "মন্তব্য";

  headerRow6.getCell(2).value = "ধরন";
  headerRow6.getCell(3).value = "কোড নং";
  headerRow6.getCell(4).value = "মোবাইল নং";
  headerRow6.getCell(5).value = "পিতা";
  headerRow6.getCell(6).value = "তারিখ";

  // Merge headers: ক্র. নং spans rows 5-6, মন্তব্য spans rows 5-6
  sheet.mergeCells("A5:A6");
  sheet.mergeCells("G5:G6");

  // Style header cells
  for (let r = 5; r <= 6; r++) {
    const row = sheet.getRow(r);
    for (let c = 1; c <= 7; c++) {
      const cell = row.getCell(c);
      cell.font = { name: "Bornomala", size: 10, bold: true };
      cell.fill = {
        type: "pattern",
        pattern: "solid",
        fgColor: { argb: "FFF2F2F2" },
      };
      cell.border = thinBorder;
      cell.alignment = centerAlignment;
    }
  }

  // Populate data rows (starting at row 7)
  let currentRow = 7;
  const rows = payload.rows || [];

  for (const person of rows) {
    const upperRow = sheet.getRow(currentRow);
    const lowerRow = sheet.getRow(currentRow + 1);
    upperRow.height = 22;
    lowerRow.height = 22;

    // Upper line
    upperRow.getCell(1).value = person.serialNoBn;
    upperRow.getCell(2).value = person.badgeNoOriginal || "";
    upperRow.getCell(3).value = person.ansarId ? person.ansarId.toUpperCase() : "";
    upperRow.getCell(4).value = person.name || "";
    upperRow.getCell(5).value = person.motherName || "";
    upperRow.getCell(6).value = null; // Blank for signature
    upperRow.getCell(7).value = null; // Blank for remarks

    // Lower line
    lowerRow.getCell(2).value = person.badgeTypeLabel || "";
    lowerRow.getCell(3).value = person.codeNo ? person.codeNo.toUpperCase() : "";
    lowerRow.getCell(4).value = person.phone ? formatBangladeshiPhone(person.phone) : "";
    lowerRow.getCell(5).value = person.fatherName || "";
    lowerRow.getCell(6).value = null; // Blank for date

    // Merge Serial No (Col A) and Remarks (Col G) across upper & lower rows
    sheet.mergeCells(`A${currentRow}:A${currentRow + 1}`);
    sheet.mergeCells(`G${currentRow}:G${currentRow + 1}`);

    // Style upper row
    for (let c = 1; c <= 7; c++) {
      const cell = upperRow.getCell(c);
      cell.font = {
        name: "Bornomala",
        size: 9.5,
        bold: c === 1 || c === 4, // Bold serial and name
      };
      cell.border = thinBorder;
      cell.alignment = centerAlignment;
    }

    // Style lower row
    for (let c = 1; c <= 7; c++) {
      const cell = lowerRow.getCell(c);
      cell.font = { name: "Bornomala", size: 9.5 };
      cell.border = thinBorder;
      cell.alignment = centerAlignment;
    }

    currentRow += 2;
  }

  // Footer Signature Block
  currentRow += 2;
  const footerRow = sheet.getRow(currentRow);
  footerRow.height = 24;
  sheet.mergeCells(`C${currentRow}:E${currentRow}`);
  footerRow.getCell(3).value = "উপ-প্রধান/সহকারী উপ-প্রধান";
  footerRow.getCell(3).font = { name: "Bornomala", size: 11, bold: true };
  footerRow.getCell(3).alignment = centerAlignment;

  const buffer = await workbook.xlsx.writeBuffer();
  return Buffer.from(buffer);
}
