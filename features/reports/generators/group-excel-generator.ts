import ExcelJS from "exceljs";
import type {
  AllGroupsReportPayload,
  GroupReportPayload,
  ReportMetadata,
} from "@/domain/reports/types";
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

const defaultMetadata: ReportMetadata = {
  reportTitle: DEFAULT_REPORT_TITLE,
  eventName: "জলসায়ে ওরস পাক-এ-শাহ চন্দ্রপুরী - ২০২৬",
  divisionName: "খানায়ে তাবারক পরিবেশন মাঠ",
  locationName: "চন্দ্রপাড়া, সদরপুর, ফরিদপুর",
  reportDate: "০১/১১/২০২৬",
};

/**
 * Formats and populates a single worksheet with an individual group's roster.
 */
function populateGroupWorksheet(
  sheet: ExcelJS.Worksheet,
  payload: GroupReportPayload,
  metadata?: ReportMetadata
) {
  sheet.pageSetup = {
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
  };

  // 7 columns matching the official Bengali reference table
  sheet.columns = [
    { key: "serial", width: 9 }, // Col A: ক্র. নং
    { key: "badge", width: 14 }, // Col B: ব্যাজ নং / ধরন
    { key: "id", width: 20 }, // Col C: আইডি নং / কোড নং
    { key: "name", width: 26 }, // Col D: নাম / মোবাইল নং
    { key: "parents", width: 24 }, // Col E: মাতা / পিতা
    { key: "sign", width: 16 }, // Col F: স্বাক্ষর / তারিখ
    { key: "remarks", width: 14 }, // Col G: মন্তব্য
  ];

  const meta = metadata || payload.metadata || defaultMetadata;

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
  row2.getCell(1).value = meta.reportTitle || DEFAULT_REPORT_TITLE;
  row2.getCell(1).font = { name: "Bornomala", size: 14, bold: true };
  row2.getCell(1).alignment = centerAlignment;

  // Row 3: Event & Division & Date
  const row3 = sheet.getRow(3);
  row3.height = 22;
  sheet.mergeCells("A3:G3");
  row3.getCell(1).value = `অনুষ্ঠানের নামঃ ${meta.eventName}   |   বিভাগঃ ${meta.divisionName}   |   তারিখঃ ${meta.reportDate}`;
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

  // Merge A5:A6 (ক্র. নং) and G5:G6 (মন্তব্য)
  sheet.mergeCells("A5:A6");
  sheet.mergeCells("G5:G6");

  for (let r = 5; r <= 6; r++) {
    const row = sheet.getRow(r);
    for (let c = 1; c <= 7; c++) {
      const cell = row.getCell(c);
      cell.font = { name: "Bornomala", size: 10.5, bold: true };
      cell.alignment = centerAlignment;
      cell.border = thinBorder;
    }
  }

  // Populate Data Rows starting at row 7
  let currentRowIndex = 7;
  for (const person of payload.rows) {
    const rUpper = sheet.getRow(currentRowIndex);
    const rLower = sheet.getRow(currentRowIndex + 1);
    rUpper.height = 22;
    rLower.height = 22;

    // Col A: Serial (merged across upper & lower)
    rUpper.getCell(1).value = person.serialNoBn;
    sheet.mergeCells(`A${currentRowIndex}:A${currentRowIndex + 1}`);

    // Col B: Badge & Type
    rUpper.getCell(2).value = person.badgeNo || "";
    rLower.getCell(2).value = person.badgeTypeLabel;

    // Col C: Ansar ID & Code No
    rUpper.getCell(3).value = person.ansarId ? person.ansarId.toUpperCase() : "";
    rLower.getCell(3).value = person.codeNo ? person.codeNo.toUpperCase() : "";

    // Col D: Name & Phone
    rUpper.getCell(4).value = person.name;
    rLower.getCell(4).value = person.phone ? formatBangladeshiPhone(person.phone) : "";

    // Col E: Parents
    rUpper.getCell(5).value = person.motherName || "";
    rLower.getCell(5).value = person.fatherName || "";

    // Col F: Sign & Date (blank for handwriting)
    rUpper.getCell(6).value = "";
    rLower.getCell(6).value = "";

    // Col G: Remarks (merged across upper & lower)
    rUpper.getCell(7).value = "";
    sheet.mergeCells(`G${currentRowIndex}:G${currentRowIndex + 1}`);

    // Style upper and lower cells
    for (let c = 1; c <= 7; c++) {
      const cUpper = rUpper.getCell(c);
      const cLower = rLower.getCell(c);

      cUpper.font = { name: "Bornomala", size: 10 };
      cUpper.alignment = centerAlignment;
      cUpper.border = thinBorder;

      cLower.font = { name: "Bornomala", size: 10 };
      cLower.alignment = centerAlignment;
      cLower.border = thinBorder;
    }

    currentRowIndex += 2;
  }
}

/**
 * Generates an Excel workbook with a single worksheet for an individual group.
 */
export async function generateSingleGroupExcel(
  payload: GroupReportPayload,
  metadata?: ReportMetadata
): Promise<Buffer> {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = "CPDS";
  workbook.lastModifiedBy = "CPDS";
  workbook.created = new Date();
  workbook.modified = new Date();

  const sheet = workbook.addWorksheet(payload.exportSlug);
  populateGroupWorksheet(sheet, payload, metadata);

  const uint8Array = await workbook.xlsx.writeBuffer();
  return Buffer.from(uint8Array);
}

/**
 * Generates a consolidated Excel workbook containing one worksheet per active group.
 */
export async function generateAllGroupsExcel(
  payload: AllGroupsReportPayload,
  metadata?: ReportMetadata
): Promise<Buffer> {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = "CPDS";
  workbook.lastModifiedBy = "CPDS";
  workbook.created = new Date();
  workbook.modified = new Date();

  for (const group of payload.groups) {
    const sheet = workbook.addWorksheet(group.exportSlug);
    populateGroupWorksheet(sheet, group, metadata || payload.metadata);
  }

  const uint8Array = await workbook.xlsx.writeBuffer();
  return Buffer.from(uint8Array);
}
