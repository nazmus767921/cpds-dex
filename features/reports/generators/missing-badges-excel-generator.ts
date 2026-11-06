import ExcelJS from "exceljs";
import type { BadgeAuditResult } from "@/domain/people/badge-audit-service";
import { enToBnDigits } from "@/domain/reports/badge-type-mapper";

export async function generateMissingBadgesExcel(
  auditResult: BadgeAuditResult
): Promise<Buffer> {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = "CPDS";
  workbook.lastModifiedBy = "CPDS";
  workbook.created = new Date();
  workbook.modified = new Date();

  const sheet = workbook.addWorksheet("Missing Badges");

  sheet.pageSetup = {
    paperSize: 9, // A4
    orientation: "portrait",
    fitToPage: true,
    fitToWidth: 1,
    fitToHeight: 0,
    margins: {
      left: 0.5,
      right: 0.5,
      top: 0.5,
      bottom: 0.5,
      header: 0.2,
      footer: 0.2,
    },
  };

  sheet.columns = [
    { key: "serial", width: 10 },
    { key: "badge", width: 22 },
    { key: "numeric", width: 16 },
    { key: "prefix", width: 16 },
    { key: "status", width: 24 },
  ];

  // Title Row
  const titleRow = sheet.addRow(["অনুপস্থিত / মিসিং ব্যাজ নম্বরের তালিকা"]);
  sheet.mergeCells("A1:E1");
  titleRow.height = 28;
  titleRow.font = { name: "Arial", size: 14, bold: true, color: { argb: "FF0F172A" } };
  titleRow.alignment = { vertical: "middle", horizontal: "center" };

  // Subtitle / Metadata Row
  const metaText = `প্রেফিক্স: ${auditResult.prefix}  |  সর্বোচ্চ ব্যাজ: ${auditResult.maxBadgeNumberBn}  |  মোট বাদ পড়া: ${auditResult.missingCountBn} টি  |  কভারেজ রেট: ${enToBnDigits(auditResult.coverageRate)}%`;
  const metaRow = sheet.addRow([metaText]);
  sheet.mergeCells("A2:E2");
  metaRow.height = 20;
  metaRow.font = { name: "Arial", size: 10, italic: true, color: { argb: "FF475569" } };
  metaRow.alignment = { vertical: "middle", horizontal: "center" };

  // Blank spacing row
  sheet.addRow([]);

  // Table Headers
  const headerRow = sheet.addRow([
    "ক্র. নং",
    "মিসিং ব্যাজ নম্বর",
    "ক্রমিক সংখ্যা",
    "প্রেফিক্স",
    "স্ট্যাটাস",
  ]);
  headerRow.height = 24;

  const headerBorder: Partial<ExcelJS.Borders> = {
    top: { style: "thin", color: { argb: "FF0F172A" } },
    left: { style: "thin", color: { argb: "FF0F172A" } },
    bottom: { style: "medium", color: { argb: "FF0F172A" } },
    right: { style: "thin", color: { argb: "FF0F172A" } },
  };

  headerRow.eachCell((cell) => {
    cell.font = { name: "Arial", size: 10, bold: true, color: { argb: "FFFFFFFF" } };
    cell.fill = {
      type: "pattern",
      pattern: "solid",
      fgColor: { argb: "FF1E293B" },
    };
    cell.alignment = { vertical: "middle", horizontal: "center" };
    cell.border = headerBorder;
  });

  const thinBorder: Partial<ExcelJS.Borders> = {
    top: { style: "thin", color: { argb: "FFE2E8F0" } },
    left: { style: "thin", color: { argb: "FFE2E8F0" } },
    bottom: { style: "thin", color: { argb: "FFE2E8F0" } },
    right: { style: "thin", color: { argb: "FFE2E8F0" } },
  };

  // Add Missing Badge Data Rows
  auditResult.missingNumbers.forEach((num, index) => {
    const serialBn = enToBnDigits(index + 1);
    const badgeBn = auditResult.missingBadgesBn[index] || `${auditResult.prefix}${enToBnDigits(num)}`;
    const numBn = enToBnDigits(num);

    const row = sheet.addRow([
      serialBn,
      badgeBn,
      numBn,
      auditResult.prefix,
      "অব্যবহৃত / বরাদ্দহীন",
    ]);
    row.height = 20;

    row.eachCell((cell, colIndex) => {
      cell.font = { name: "Arial", size: 10, color: { argb: "FF0F172A" } };
      cell.alignment = {
        vertical: "middle",
        horizontal: colIndex === 5 ? "left" : "center",
      };
      cell.border = thinBorder;
      if (index % 2 === 1) {
        cell.fill = {
          type: "pattern",
          pattern: "solid",
          fgColor: { argb: "FFF8FAFC" },
        };
      }
    });
  });

  // Freeze top rows so headers stay fixed during scrolling
  sheet.views = [{ state: "frozen", ySplit: 4 }];

  const buffer = await workbook.xlsx.writeBuffer();
  return Buffer.from(buffer);
}
