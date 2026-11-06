import ExcelJS from "exceljs";
import type { CombinedReportPayload } from "@/domain/reports/types";
import { populateReportWorksheet } from "./report-worksheet-builder";

export async function generateCombinedReportExcel(
  payload: CombinedReportPayload
): Promise<Buffer> {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = "CPDS";
  workbook.lastModifiedBy = "CPDS";
  workbook.created = new Date();
  workbook.modified = new Date();

  const sheet = workbook.addWorksheet("Combined");
  populateReportWorksheet(sheet, payload.rows || [], payload.metadata);

  const buffer = await workbook.xlsx.writeBuffer();
  return Buffer.from(buffer);
}
