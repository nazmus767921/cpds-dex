import { parse } from "csv-parse/sync";

export interface CsvParserOptions {
  delimiter?: string;
  relaxColumnCount?: boolean;
}

export interface ParsedCsvResult {
  headers: string[];
  rows: Record<string, string>[];
  totalRows: number;
  rawLinesCount: number;
}

/**
 * Parses raw CSV text content safely.
 * Invariants:
 * - Automatically removes UTF-8 BOM if present.
 * - Always treats all cell values strictly as strings (no casting to numbers, dates, or booleans).
 * - Preserves leading zeros in codes, phones, Ansar IDs, and badge numbers.
 * - Skips empty and whitespace-only lines.
 */
export async function parseCsvString(
  content: string,
  options: CsvParserOptions = {}
): Promise<ParsedCsvResult> {
  // Strip BOM if present
  const sanitizedContent = content.startsWith("\uFEFF")
    ? content.slice(1)
    : content;

  if (!sanitizedContent.trim()) {
    return {
      headers: [],
      rows: [],
      totalRows: 0,
      rawLinesCount: 0,
    };
  }

  const records: string[][] = parse(sanitizedContent, {
    delimiter: options.delimiter,
    relaxColumnCount: options.relaxColumnCount ?? true,
    skip_empty_lines: true,
    trim: true,
    cast: false, // MANDATORY: preserve raw strings with leading zeros
    bom: true,
  });

  if (records.length === 0) {
    return {
      headers: [],
      rows: [],
      totalRows: 0,
      rawLinesCount: 0,
    };
  }

  // First row is headers
  const rawHeaders = records[0];
  const headers = rawHeaders.map((h) => h.trim());

  const dataRecords = records.slice(1);
  const rows: Record<string, string>[] = [];

  for (const record of dataRecords) {
    const rowObj: Record<string, string> = {};
    headers.forEach((header, index) => {
      rowObj[header] = record[index] !== undefined ? record[index].trim() : "";
    });
    rows.push(rowObj);
  }

  return {
    headers,
    rows,
    totalRows: rows.length,
    rawLinesCount: records.length,
  };
}
