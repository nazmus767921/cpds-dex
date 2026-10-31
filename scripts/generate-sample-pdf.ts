import fs from "node:fs";
import path from "node:path";
import { generateCombinedReportHtml } from "../features/reports/generators/combined-html-template";
import { renderHtmlToPdf } from "../features/reports/generators/pdf-generator";
import { generateCombinedReportExcel } from "../features/reports/generators/excel-generator";
import type { CombinedReportPayload, CombinedReportRow } from "../domain/reports/types";
import { enToBnDigits } from "../domain/reports/badge-type-mapper";

function createMockRow(
  serialNo: number,
  badgeNo: string,
  badgeType: "সবুজ" | "হলুদ" | "কমলা" | "লাল",
  tier: "deputy_head" | "assistant_deputy_head" | "group_leader" | "group_member",
  name: string,
  designationName: string
): CombinedReportRow {
  return {
    serialNo,
    serialNoBn: enToBnDigits(serialNo),
    badgeNoOriginal: badgeNo,
    badgeTypeLabel: badgeType,
    tier,
    personId: `person-${serialNo}`,
    name,
    ansarId: `ARFD${1000 + serialNo}`,
    codeNo: `BDDHA${2000 + serialNo}`,
    phone: `01711-${String(100000 + serialNo).slice(1)}`,
    fatherName: `পিতা ${enToBnDigits(serialNo)}`,
    motherName: `মাতা ${enToBnDigits(serialNo)}`,
    designationNameBn: designationName,
    signature: null,
    reportDate: null,
    remarks: null,
  };
}

async function main() {
  console.log("Generating sample 48-row Combined Report fixture...");

  const rows: CombinedReportRow[] = [];

  // Row 1: Deputy Head
  rows.push(
    createMockRow(1, "১৬", "সবুজ", "deputy_head", "মোঃ নাহিদুল ইসলাম", "উপ-প্রধান")
  );

  // Rows 2-3: Assistant Deputy Heads
  rows.push(
    createMockRow(2, "১৬-১", "হলুদ", "assistant_deputy_head", "মোঃ রফিকুল ইসলাম", "সহকারী উপ-প্রধান - ১")
  );
  rows.push(
    createMockRow(3, "১৬-২", "হলুদ", "assistant_deputy_head", "মোঃ জাহিদুল হাসান", "সহকারী উপ-প্রধান - ২")
  );

  // Rows 4-39: Group Leaders (36 leaders)
  for (let i = 1; i <= 35; i++) {
    rows.push(
      createMockRow(
        3 + i,
        `১৬/${i}`,
        "কমলা",
        "group_leader",
        `গ্রুপ লিডার ${enToBnDigits(i)}`,
        "গ্রুপ লিডার"
      )
    );
  }
  rows.push(
    createMockRow(
      39,
      "১৬/২৪৬",
      "কমলা",
      "group_leader",
      "গ্রুপ লিডার বিশেষ",
      "গ্রুপ লিডার"
    )
  );

  // Rows 40-48: Members (9 members)
  for (let i = 36; i <= 44; i++) {
    rows.push(
      createMockRow(
        4 + i,
        `১৬/${i}`,
        "লাল",
        "group_member",
        `সদস্য ${enToBnDigits(i)}`,
        i === 36 ? "সহকারী গ্রুপ লিডার" : "সাধারণ সদস্য"
      )
    );
  }

  const payload: CombinedReportPayload = {
    metadata: {
      eventName: "জলসায়ে ওরস পাক-এ-শাহ চন্দ্রপুরী - ২০২৬",
      divisionName: "খানায়ে তাবারক পরিবেশন মাঠ",
      locationName: "পাক দরবার শরীফ",
      reportDate: "০১/১১/২০২৬",
      generatedAt: new Date().toISOString(),
    },
    readiness: {
      isReady: true,
      canExport: true,
      totalActivePersonnel: 48,
      totalIncludedRows: 48,
      totalUnassignedPersonnel: 0,
      tierCounts: {
        deputyHead: 1,
        assistantDeputyHead: 2,
        groupLeader: 36,
        groupMember: 9,
      },
      issues: [],
    },
    rows,
  };

  const html = generateCombinedReportHtml(payload);
  const pdfBuffer = await renderHtmlToPdf(html);
  const excelBuffer = await generateCombinedReportExcel(payload);

  const outDir = path.join(process.cwd(), "docs", "references");
  const pdfOut = path.join(outDir, "combined-report-generated.pdf");
  const xlsxOut = path.join(outDir, "combined-report-generated.xlsx");

  fs.writeFileSync(pdfOut, pdfBuffer);
  fs.writeFileSync(xlsxOut, excelBuffer);

  console.log(`Saved PDF to: ${pdfOut} (${pdfBuffer.length} bytes)`);
  console.log(`Saved XLSX to: ${xlsxOut} (${excelBuffer.length} bytes)`);
}

main().catch((err) => {
  console.error("Error generating sample output:", err);
  process.exit(1);
});
