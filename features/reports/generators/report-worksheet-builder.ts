import ExcelJS from "exceljs";
import type {
  CombinedReportRow,
  GroupReportRow,
  ReportMetadata,
} from "@/domain/reports/types";
import { formatBangladeshiPhone } from "@/domain/people/phone";
import {
  DEFAULT_REPORT_TITLE,
  formatIsoToBnDate,
} from "../schemas/report-export-schema";

export const thinBorder: Partial<ExcelJS.Borders> = {
  top: { style: "thin", color: { argb: "FF000000" } },
  left: { style: "thin", color: { argb: "FF000000" } },
  bottom: { style: "thin", color: { argb: "FF000000" } },
  right: { style: "thin", color: { argb: "FF000000" } },
};

export const centerAlignment: Partial<ExcelJS.Alignment> = {
  vertical: "middle",
  horizontal: "center",
  wrapText: true,
};

export const defaultReportMetadata: ReportMetadata = {
  reportTitle: DEFAULT_REPORT_TITLE,
  eventName: "জলসায়ে ওরস পাক-এ-শাহ চন্দ্রপুরী - ২০২৬",
  divisionName: "খানায়ে তাবারক পরিবেশন মাঠ",
  reportDate: "০১/১১/২০২৬",
};

export type ReportRowLike = (CombinedReportRow | GroupReportRow) & {
  badgeNoOriginal?: string | null;
  badgeNo?: string | null;
};

/**
 * Builds paginated Excel worksheets that match the PDF printout 1:1:
 * - A4 Portrait with 8mm (0.315 in) margins
 * - Native frozen header pane (Rows 1-6 pinned on screen)
 * - Native Excel Print Titles (Rows 1-6 repeated at the top of every printed page)
 * - Exact 18 records per printed page using explicit horizontal page breaks
 * - Row height 21pt for comfortable Bengali readability
 * - Merged A-D for Event Name (prevents cutoff)
 * - Merged E-G for Division & Date (right aligned with spacing)
 * - Native Excel Page Footer with centered "উপ-প্রধান/সহকারী উপ-প্রধান" (11pt bold)
 */
export function populateReportWorksheet(
  sheet: ExcelJS.Worksheet,
  rows: ReportRowLike[],
  metadata?: ReportMetadata,
  options?: { rowHeight?: number }
): void {
  // Page setup matching PDF @page { size: A4 portrait; margin: 8mm; }
  sheet.pageSetup = {
    paperSize: 9, // A4
    orientation: "portrait",
    fitToPage: true,
    fitToWidth: 1,
    fitToHeight: 0,
    printTitlesRow: "1:6",
    margins: {
      left: 0.315,
      right: 0.315,
      top: 0.315,
      bottom: 0.5,
      header: 0.15,
      footer: 0.25,
    },
  };

  // Native Excel Page Footer (prints centered at the bottom of every page)
  const footerText = (metadata?.reportFooter !== undefined ? metadata.reportFooter : "উপ-প্রধান/সহকারী উপ-প্রধান").trim();
  sheet.headerFooter = {
    differentFirst: false,
    differentOddEven: false,
    oddFooter: footerText ? `&C&"Bornomala,Bold"&11 ${footerText}` : "",
  };

  // Freeze rows 1-6 so headers stay pinned when scrolling on screen
  sheet.views = [{ state: "frozen", ySplit: 6 }];

  // 7 columns matching the reference table proportions (A4 portrait printable width)
  sheet.columns = [
    { key: "serial", width: 6.5 }, // Col A: ক্র. নং
    { key: "badge", width: 12 },   // Col B: ব্যাজ নং / ধরন
    { key: "id", width: 18 },      // Col C: আইডি নং / কোড নং
    { key: "name", width: 25 },    // Col D: নাম / মোবাইল নং
    { key: "parents", width: 25 }, // Col E: মাতা / পিতা
    { key: "sign", width: 16 },    // Col F: স্বাক্ষর / তারিখ
    { key: "remarks", width: 12 }, // Col G: মন্তব্য
  ];

  const meta = metadata || defaultReportMetadata;
  const reportTitle = meta.reportTitle || DEFAULT_REPORT_TITLE;
  const formattedReportDate = formatIsoToBnDate(meta.reportDate);

  // Row 1: Invocations (Left, Center, Right)
  const rInvocations = sheet.getRow(1);
  rInvocations.height = 22;

  sheet.mergeCells("A1:B1");
  const invLeft = rInvocations.getCell(1);
  invLeft.value = "ইয়া আল্লাহ্!";
  invLeft.font = { name: "Bornomala", size: 11, bold: true };
  invLeft.alignment = { vertical: "middle", horizontal: "left" };

  sheet.mergeCells("C1:E1");
  const invCenter = rInvocations.getCell(3);
  invCenter.value = "ইয়া রাহমানু!!";
  invCenter.font = { name: "Bornomala", size: 11, bold: true };
  invCenter.alignment = centerAlignment;

  sheet.mergeCells("F1:G1");
  const invRight = rInvocations.getCell(6);
  invRight.value = "ইয়া রাহীম!!!";
  invRight.font = { name: "Bornomala", size: 11, bold: true };
  invRight.alignment = { vertical: "middle", horizontal: "right" };

  // Row 2: Document Title (Centered across A-G)
  const rTitle = sheet.getRow(2);
  rTitle.height = 26;
  sheet.mergeCells("A2:G2");
  const titleCell = rTitle.getCell(1);
  titleCell.value = reportTitle;
  titleCell.font = { name: "Bornomala", size: 14, bold: true };
  titleCell.alignment = centerAlignment;

  // Row 3: Metadata
  // Merged A-D: অনুষ্ঠানের নাম (left-aligned)
  // Merged E-G: বিভাগ and তারিখ (right-aligned, separated with multiple spaces)
  const rMeta = sheet.getRow(3);
  rMeta.height = 22;

  sheet.mergeCells("A3:D3");
  const metaEvent = rMeta.getCell(1);
  metaEvent.value = `অনুষ্ঠানের নামঃ ${meta.eventName || ""}`;
  metaEvent.font = { name: "Bornomala", size: 10.5, bold: true };
  metaEvent.alignment = { vertical: "middle", horizontal: "left" };

  sheet.mergeCells("E3:G3");
  const metaDivDate = rMeta.getCell(5);
  metaDivDate.value = `বিভাগঃ ${meta.divisionName || ""}     তারিখঃ ${formattedReportDate}`;
  metaDivDate.font = { name: "Bornomala", size: 10.5, bold: true };
  metaDivDate.alignment = { vertical: "middle", horizontal: "right" };

  // Row 4: Empty spacing row
  sheet.getRow(4).height = 8;

  // Table Headers: Row 5 (Upper) & Row 6 (Lower)
  const headerRowUpper = sheet.getRow(5);
  const headerRowLower = sheet.getRow(6);
  headerRowUpper.height = 22;
  headerRowLower.height = 22;

  headerRowUpper.getCell(1).value = "ক্র. নং";
  headerRowUpper.getCell(2).value = "ব্যাজ নং";
  headerRowUpper.getCell(3).value = "আইডি নং";
  headerRowUpper.getCell(4).value = "নাম";
  headerRowUpper.getCell(5).value = "মাতা";
  headerRowUpper.getCell(6).value = "স্বাক্ষর";
  headerRowUpper.getCell(7).value = "মন্তব্য";

  headerRowLower.getCell(2).value = "ধরন";
  headerRowLower.getCell(3).value = "কোড নং";
  headerRowLower.getCell(4).value = "মোবাইল নং";
  headerRowLower.getCell(5).value = "পিতা";
  headerRowLower.getCell(6).value = "তারিখ";

  // Merge Serial No (Col A) and Remarks (Col G) across upper & lower rows
  sheet.mergeCells("A5:A6");
  sheet.mergeCells("G5:G6");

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

  // Populate data rows starting at Row 7
  let currentDataRow = 7;
  const rowCount = rows.length;

  const rowHeight = options?.rowHeight ?? 21;

  for (let idx = 0; idx < rowCount; idx++) {
    const person = rows[idx];
    const upperRow = sheet.getRow(currentDataRow);
    const lowerRow = sheet.getRow(currentDataRow + 1);
    upperRow.height = rowHeight;
    lowerRow.height = rowHeight;

    const badgeNo =
      person.badgeNoOriginal ?? person.badgeNo ?? "";

    // Upper line
    upperRow.getCell(1).value = person.serialNoBn;
    upperRow.getCell(2).value = badgeNo;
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
    sheet.mergeCells(`A${currentDataRow}:A${currentDataRow + 1}`);
    sheet.mergeCells(`G${currentDataRow}:G${currentDataRow + 1}`);

    // Style upper row
    for (let c = 1; c <= 7; c++) {
      const cell = upperRow.getCell(c);
      cell.font = {
        name: "Bornomala",
        size: 9.5,
        bold: c === 1 || c === 4,
      };
      cell.border = thinBorder;
      cell.alignment = centerAlignment;
    }

    // Style lower row
    for (let c = 1; c <= 7; c++) {
      const cell = lowerRow.getCell(c);
      cell.font = {
        name: "Bornomala",
        size: 9.5,
        bold: c === 2, // badgeTypeLabel bold
      };
      cell.border = thinBorder;
      cell.alignment = centerAlignment;
    }

    // Add horizontal page break after every 18 records (except the last record)
    if ((idx + 1) % 18 === 0 && idx < rowCount - 1) {
      lowerRow.addPageBreak();
    }

    currentDataRow += 2;
  }
}
