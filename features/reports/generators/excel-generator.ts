import ExcelJS from "exceljs";
import type { CombinedReportPayload } from "@/domain/reports/types";
import { populateReportWorksheet } from "./report-worksheet-builder";

export interface GenerateCombinedReportExcelOptions {
  isBlankFormat?: boolean;
  rowHeight?: number;
}

export async function generateCombinedReportExcel(
  payload: CombinedReportPayload,
  options?: GenerateCombinedReportExcelOptions
): Promise<Buffer> {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = "CPDS";
  workbook.lastModifiedBy = "CPDS";
  workbook.created = new Date();
  workbook.modified = new Date();

  const sheet = workbook.addWorksheet("Combined");
  const rowHeight = options?.rowHeight ?? (options?.isBlankFormat ? 27 : 21);
  populateReportWorksheet(sheet, payload.rows || [], payload.metadata, {
    rowHeight,
  });

  const buffer = await workbook.xlsx.writeBuffer();
  return Buffer.from(buffer);
}
