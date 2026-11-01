import type {
  AllGroupsReportPayload,
  GroupReportPayload,
  ReportMetadata,
} from "@/domain/reports/types";
import { getBornomalaFontFaces } from "./font-assets";
import { formatBangladeshiPhone } from "@/domain/people/phone";

function escapeHtml(str: string | null | undefined): string {
  if (!str) return "";
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

function chunkArray<T>(array: T[], size: number): T[][] {
  const result: T[][] = [];
  for (let i = 0; i < array.length; i += size) {
    result.push(array.slice(i, i + size));
  }
  return result;
}

const defaultMetadata: ReportMetadata = {
  eventName: "জলসায়ে ওরস পাক-এ-শাহ চন্দ্রপুরী - ২০২৬",
  divisionName: "খানায়ে তাবারক পরিবেশন মাঠ",
  locationName: "চন্দ্রপাড়া, সদরপুর, ফরিদপুর",
  reportDate: "০১/১১/২০২৬",
};

/**
 * Builds HTML page elements for a single group.
 */
function buildGroupPagesHtml(
  payload: GroupReportPayload,
  metadata?: ReportMetadata
): string[] {
  const rows = payload.rows || [];
  const pages = chunkArray(rows, 16);

  // If empty, generate at least one empty page frame
  if (pages.length === 0) {
    pages.push([]);
  }

  const meta = metadata || payload.metadata || defaultMetadata;

  return pages.map((pageRows) => {
    const tableRowsHtml = pageRows
      .map((row) => {
        return `
        <tr>
          <td rowspan="2" class="center-text bold-text serial-cell">${escapeHtml(row.serialNoBn)}</td>
          <td class="center-text badge-cell">${escapeHtml(row.badgeNo || "")}</td>
          <td class="center-text id-cell">${escapeHtml(row.ansarId?.toUpperCase() || "")}</td>
          <td class="center-text bold-text name-cell">${escapeHtml(row.name)}</td>
          <td class="center-text mother-cell">${escapeHtml(row.motherName || "")}</td>
          <td class="blank-cell signature-cell"></td>
          <td rowspan="2" class="blank-cell remarks-cell"></td>
        </tr>
        <tr>
          <td class="center-text badge-type-cell">${escapeHtml(row.badgeTypeLabel)}</td>
          <td class="center-text code-cell">${escapeHtml(row.codeNo?.toUpperCase() || "")}</td>
          <td class="center-text phone-cell">${escapeHtml(row.phone ? formatBangladeshiPhone(row.phone) : "")}</td>
          <td class="center-text father-cell">${escapeHtml(row.fatherName || "")}</td>
          <td class="blank-cell date-cell"></td>
        </tr>`;
      })
      .join("\n");

    return `
    <div class="report-page">
      <header class="report-header">
        <div class="invocations">
          <span class="invocation-left">ইয়া আল্লাহ্!</span>
          <span class="invocation-center">ইয়া রাহমানু!!</span>
          <span class="invocation-right">ইয়া রাহীম!!!</span>
        </div>
        <h1 class="report-title">বিভাগীয় আনসার ডিভিশনের ব্যাজ বিতরণের নামীয় তালিকা</h1>
        <div class="metadata-row">
          <div class="metadata-item meta-event">
            <span class="meta-label">অনুষ্ঠানের নামঃ</span>
            <span class="meta-value">${escapeHtml(meta.eventName)}</span>
          </div>
          <div class="metadata-item meta-division">
            <span class="meta-label">বিভাগঃ</span>
            <span class="meta-value">${escapeHtml(meta.divisionName)}</span>
          </div>
          <div class="metadata-item meta-date">
            <span class="meta-label">তারিখঃ</span>
            <span class="meta-value">${escapeHtml(meta.reportDate)}</span>
          </div>
        </div>
      </header>

      <main class="report-main">
        <table class="report-table">
          <thead>
            <tr>
              <th rowspan="2" class="col-serial">ক্র. নং</th>
              <th class="col-badge">ব্যাজ নং</th>
              <th class="col-id">আইডি নং</th>
              <th class="col-name">নাম</th>
              <th class="col-mother">মাতা</th>
              <th class="col-sign">স্বাক্ষর</th>
              <th rowspan="2" class="col-remarks">মন্তব্য</th>
            </tr>
            <tr>
              <th class="col-type">ধরন</th>
              <th class="col-code">কোড নং</th>
              <th class="col-phone">মোবাইল নং</th>
              <th class="col-father">পিতা</th>
              <th class="col-date">তারিখ</th>
            </tr>
          </thead>
          <tbody>
            ${tableRowsHtml}
          </tbody>
        </table>
      </main>

      <footer class="report-footer">
        <div class="signature-box">
          <div class="signature-designation">উপ-প্রধান/সহকারী উপ-প্রধান</div>
        </div>
      </footer>
    </div>`;
  });
}

function wrapDocumentHtml(pageHtmls: string[]): string {
  const { fontFaceCss } = getBornomalaFontFaces();

  // Mark the last page so it avoids trailing blank page break
  const formattedPages = pageHtmls.map((html, idx) => {
    if (idx === pageHtmls.length - 1) {
      return html.replace('class="report-page"', 'class="report-page last-page"');
    }
    return html;
  });

  return `<!DOCTYPE html>
<html lang="bn">
<head>
  <meta charset="UTF-8">
  <title>গ্রুপ প্রতিবেদন</title>
  <style>
    ${fontFaceCss}

    @page {
      size: A4 portrait;
      margin: 12mm 12mm 12mm 12mm;
    }

    * {
      box-sizing: border-box;
      margin: 0;
      padding: 0;
    }

    body {
      font-family: 'Bornomala', sans-serif;
      font-size: 10.5pt;
      line-height: 1.2;
      color: #000;
      background: #fff;
      -webkit-font-smoothing: antialiased;
    }

    .report-page {
      width: 100%;
      height: 100%;
      page-break-after: always;
      display: flex;
      flex-direction: column;
      position: relative;
    }

    .report-page.last-page {
      page-break-after: avoid;
    }

    .report-header {
      margin-bottom: 8px;
    }

    .invocations {
      display: flex;
      justify-content: space-between;
      align-items: center;
      font-size: 11pt;
      font-weight: 700;
      margin-bottom: 4px;
    }

    .invocation-left { text-align: left; }
    .invocation-center { text-align: center; }
    .invocation-right { text-align: right; }

    .report-title {
      text-align: center;
      font-size: 15pt;
      font-weight: 700;
      margin: 6px 0 8px 0;
      letter-spacing: 0.3px;
    }

    .metadata-row {
      display: flex;
      justify-content: space-between;
      align-items: center;
      font-size: 10.5pt;
      border-bottom: 1.5px solid #000;
      padding-bottom: 4px;
    }

    .metadata-item {
      display: flex;
      align-items: center;
      gap: 6px;
    }

    .meta-event {
      flex: 1.4;
      text-align: left;
    }

    .meta-division {
      flex: 1.1;
      text-align: center;
      justify-content: center;
    }

    .meta-date {
      flex: 0.8;
      text-align: right;
      justify-content: flex-end;
    }

    .meta-label {
      font-weight: 700;
    }

    .meta-value {
      font-weight: 700;
    }

    .report-main {
      flex: 1;
      margin-top: 4px;
    }

    .report-table {
      width: 100%;
      border-collapse: collapse;
      table-layout: fixed;
    }

    .report-table th,
    .report-table td {
      border: 1px solid #000;
      padding: 3px 2px;
      font-size: 9.5pt;
      vertical-align: middle;
      overflow: hidden;
      word-break: break-word;
    }

    .report-table thead th {
      font-weight: 700;
      text-align: center;
      background-color: #fff;
    }

    .center-text {
      text-align: center;
    }

    .bold-text {
      font-weight: 700;
    }

    /* Fixed Column Widths matching reference */
    .col-serial, .serial-cell { width: 5.5%; }
    .col-badge, .badge-cell, .col-type, .badge-type-cell { width: 9%; }
    .col-id, .id-cell, .col-code, .code-cell { width: 17.5%; }
    .col-name, .name-cell, .col-phone, .phone-cell { width: 22.5%; }
    .col-mother, .mother-cell, .col-father, .father-cell { width: 21%; }
    .col-sign, .signature-cell, .col-date, .date-cell { width: 13.5%; }
    .col-remarks, .remarks-cell { width: 11%; }

    .serial-cell {
      font-size: 10.5pt;
    }

    .name-cell {
      font-size: 10pt;
    }

    .badge-type-cell {
      font-weight: 700;
    }

    .blank-cell {
      height: 24px;
    }

    .report-footer {
      margin-top: auto;
      padding-top: 14px;
      display: flex;
      justify-content: center;
      align-items: flex-end;
    }

    .signature-box {
      text-align: center;
      width: 240px;
      border-top: 1px dashed #000;
      padding-top: 4px;
    }

    .signature-designation {
      font-size: 10.5pt;
      font-weight: 700;
    }
  </style>
</head>
<body>
  ${formattedPages.join("\n")}
</body>
</html>`;
}

/**
 * Generates printable HTML for a single individual group report.
 */
export function renderSingleGroupHtml(
  payload: GroupReportPayload,
  metadata?: ReportMetadata
): string {
  const pages = buildGroupPagesHtml(payload, metadata);
  return wrapDocumentHtml(pages);
}

/**
 * Generates printable HTML containing all active groups sequentially.
 * Each group starts on a new page.
 */
export function renderAllGroupsHtml(
  payload: AllGroupsReportPayload,
  metadata?: ReportMetadata
): string {
  const allPages: string[] = [];
  for (const group of payload.groups) {
    const groupPages = buildGroupPagesHtml(
      group,
      metadata || payload.metadata
    );
    allPages.push(...groupPages);
  }
  return wrapDocumentHtml(allPages);
}
