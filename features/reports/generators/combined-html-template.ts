import type { CombinedReportPayload } from "@/domain/reports/types";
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

export function generateCombinedReportHtml(payload: CombinedReportPayload): string {
  const { fontFaceCss } = getBornomalaFontFaces();
  const rows = payload.rows || [];
  const pages = chunkArray(rows, 16);

  // If empty, generate at least one empty page frame
  if (pages.length === 0) {
    pages.push([]);
  }

  const { eventName, divisionName, reportDate } = payload.metadata;

  const pageHtmls = pages.map((pageRows, pageIndex) => {
    const isLastPage = pageIndex === pages.length - 1;

    const tableRowsHtml = pageRows
      .map((row) => {
        return `
        <tr>
          <td rowspan="2" class="center-text bold-text serial-cell">${escapeHtml(row.serialNoBn)}</td>
          <td class="center-text badge-cell">${escapeHtml(row.badgeNoOriginal || "")}</td>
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
    <div class="report-page ${isLastPage ? "last-page" : ""}">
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
            <span class="meta-value">${escapeHtml(eventName)}</span>
          </div>
          <div class="metadata-item meta-division">
            <span class="meta-label">বিভাগঃ</span>
            <span class="meta-value">${escapeHtml(divisionName)}</span>
          </div>
          <div class="metadata-item meta-date">
            <span class="meta-label">তারিখঃ</span>
            <span class="meta-value">${escapeHtml(reportDate)}</span>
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

  return `<!DOCTYPE html>
<html lang="bn">
<head>
  <meta charset="UTF-8">
  <title>সম্মিলিত সাংগঠনিক প্রতিবেদন</title>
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

    .meta-event {
      flex: 1.4;
      text-align: left;
    }

    .meta-division {
      flex: 1.1;
      text-align: center;
    }

    .meta-date {
      flex: 0.8;
      text-align: right;
    }

    .meta-label {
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
      vertical-align: middle;
      font-size: 9.5pt;
      overflow: hidden;
      word-wrap: break-word;
    }

    .report-table th {
      background-color: #f7f7f7;
      font-weight: 700;
      text-align: center;
    }

    /* Column Widths matching source reference */
    .col-serial { width: 5.5%; }
    .col-badge, .col-type { width: 10.5%; }
    .col-id, .col-code { width: 16%; }
    .col-name, .col-phone { width: 22%; }
    .col-mother, .col-father { width: 21%; }
    .col-sign, .col-date { width: 14%; }
    .col-remarks { width: 11%; }

    .center-text {
      text-align: center;
    }

    .bold-text {
      font-weight: 700;
    }

    .blank-cell {
      height: 18px;
    }

    .report-footer {
      margin-top: 18px;
      display: flex;
      justify-content: center;
      align-items: center;
      padding-bottom: 6px;
    }

    .signature-box {
      text-align: center;
      min-width: 200px;
      padding-top: 24px;
      border-top: 1px dotted #555;
    }

    .signature-designation {
      font-weight: 700;
      font-size: 11pt;
    }
  </style>
</head>
<body>
  ${pageHtmls.join("\n")}
</body>
</html>`;
}
