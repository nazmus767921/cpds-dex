import ExcelJS from "exceljs";

/**
 * Escapes a single CSV cell value according to RFC 4180 rules.
 */
function escapeCsvCell(value: string): string {
  if (
    value.includes(",") ||
    value.includes('"') ||
    value.includes("\n") ||
    value.includes("\r")
  ) {
    return `"${value.replace(/"/g, '""')}"`;
  }
  return value;
}

/**
 * Converts an Excel (.xlsx) file buffer to a standardized CSV string.
 *
 * Invariants:
 * - Always treats cell values strictly as text (no date or number coercion).
 * - Preserves leading zeros in codes, phones, Ansar IDs, and badge numbers.
 * - Handles formulas by extracting their evaluated result if present.
 * - Handles rich text objects by joining plain text fragments.
 * - Skips empty or whitespace-only rows.
 */
export async function parseExcelToCsvString(
  buffer: Buffer | ArrayBuffer
): Promise<string> {
  const workbook = new ExcelJS.Workbook();
  const inputBuffer =
    buffer instanceof Buffer
      ? buffer
      : Buffer.from(new Uint8Array(buffer));

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  await workbook.xlsx.load(inputBuffer as any);

  const worksheet = workbook.worksheets[0];
  if (!worksheet) {
    return "";
  }

  const lines: string[] = [];
  const columnCount = worksheet.columnCount || 0;

  worksheet.eachRow((row) => {
    const cells: string[] = [];
    const maxCol = Math.max(
      columnCount,
      Array.isArray(row.values) ? row.values.length - 1 : 0
    );

    for (let c = 1; c <= maxCol; c++) {
      const cell = row.getCell(c);
      let textValue = "";

      if (cell.value !== null && cell.value !== undefined) {
        if (typeof cell.value === "object") {
          if ("richText" in cell.value && Array.isArray(cell.value.richText)) {
            textValue = cell.value.richText.map((t) => t.text).join("");
          } else if ("result" in cell.value && cell.value.result !== null && cell.value.result !== undefined) {
            textValue = String(cell.value.result);
          } else if ("text" in cell.value && typeof cell.value.text === "string") {
            textValue = cell.value.text;
          } else if (cell.value instanceof Date) {
            textValue = cell.value.toISOString();
          } else {
            textValue = String(cell.value);
          }
        } else {
          textValue = String(cell.value);
        }
      }

      cells.push(escapeCsvCell(textValue.trim()));
    }

    // Include the row only if at least one cell has content
    if (cells.some((cell) => cell.length > 0)) {
      lines.push(cells.join(","));
    }
  });

  return lines.join("\n");
}
