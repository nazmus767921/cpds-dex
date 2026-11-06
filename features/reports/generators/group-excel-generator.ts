import ExcelJS from "exceljs";
import type {
  AllGroupsReportPayload,
  GroupReportPayload,
  ReportMetadata,
} from "@/domain/reports/types";
import { populateReportWorksheet } from "./report-worksheet-builder";

/**
 * Formats and populates a single worksheet with an individual group's roster.
 */
export function populateGroupWorksheet(
  sheet: ExcelJS.Worksheet,
  payload: GroupReportPayload,
  metadata?: ReportMetadata
): void {
  populateReportWorksheet(sheet, payload.rows || [], metadata || payload.metadata);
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
