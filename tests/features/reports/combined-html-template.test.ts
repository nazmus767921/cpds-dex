import { describe, it, expect } from "vitest";
import { generateCombinedReportHtml } from "@/features/reports/generators/combined-html-template";
import type { CombinedReportPayload, CombinedReportRow } from "@/domain/reports/types";

describe("Combined Report HTML Template Generator", () => {
  const createSampleRow = (serialNo: number): CombinedReportRow => ({
    serialNo,
    serialNoBn: serialNo.toLocaleString("bn-BD"),
    badgeNoOriginal: `১৬/${serialNo}`,
    badgeTypeLabel: "কমলা",
    tier: "group_leader",
    personId: `person-${serialNo}`,
    name: `সদস্য ${serialNo}`,
    ansarId: `ANSAR-${serialNo}`,
    codeNo: `CODE-${serialNo}`,
    phone: "01700000000",
    fatherName: `পিতা ${serialNo}`,
    motherName: `মাতা ${serialNo}`,
    designationNameBn: "গ্রুপ লিডার",
    signature: null,
    reportDate: null,
    remarks: null,
  });

  const samplePayload: CombinedReportPayload = {
    metadata: {
      eventName: "জলসায়ে ওরস পাক-এ-শাহ চন্দ্রপুরী - ২০২৬",
      divisionName: "খানায়ে তাবারক পরিবেশন মাঠ",
      locationName: "পাক দরবার শরীফ",
      reportDate: "০১/১১/২০২৬",
      generatedAt: "2026-11-01T00:00:00.000Z",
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
        groupLeader: 35,
        groupMember: 10,
      },
      issues: [],
    },
    rows: Array.from({ length: 48 }, (_, i) => createSampleRow(i + 1)),
  };

  it("chunks 48 records into exactly 3 pages of 16 records each", () => {
    const html = generateCombinedReportHtml(samplePayload);

    // Should include Bornomala font-face
    expect(html).toContain("@font-face");
    expect(html).toContain("font-family: 'Bornomala'");

    // Document invocations and titles
    expect(html).toContain("ইয়া আল্লাহ্!");
    expect(html).toContain("ইয়া রাহমানু!!");
    expect(html).toContain("ইয়া রাহীম!!!");
    expect(html).toContain("বিভাগীয় আনসার ডিভিশনের ব্যাজ বিতরণের নামীয় তালিকা");

    // Metadata
    expect(html).toContain("জলসায়ে ওরস পাক-এ-শাহ চন্দ্রপুরী - ২০২৬");
    expect(html).toContain("খানায়ে তাবারক পরিবেশন মাঠ");
    expect(html).toContain("০১/১১/২০২৬");

    // 3 distinct page wrappers
    const pageMatches = html.match(/class=["'][^"']*report-page[^"']*["']/g);
    expect(pageMatches?.length).toBe(3);

    // Check footer on pages
    const footerMatches = html.match(/উপ-প্রধান\/সহকারী উপ-প্রধান/g);
    expect(footerMatches?.length).toBe(3);

    // Verify first row and last row serials in Bengali
    expect(html).toContain(">১<");
    expect(html).toContain(">৪৮<");

    // Verify blank cells for signature and remarks
    expect(html).toContain('class="blank-cell signature-cell"');
    expect(html).toContain('class="blank-cell date-cell"');
    expect(html).toContain('class="blank-cell remarks-cell"');
  });

  it("handles empty or partial page count properly", () => {
    const singlePagePayload: CombinedReportPayload = {
      ...samplePayload,
      rows: Array.from({ length: 5 }, (_, i) => createSampleRow(i + 1)),
    };

    const html = generateCombinedReportHtml(singlePagePayload);
    const pageMatches = html.match(/class=["'][^"']*report-page[^"']*["']/g);
    expect(pageMatches?.length).toBe(1);
    expect(html).toContain(">১<");
    expect(html).toContain(">৫<");
  });
});
