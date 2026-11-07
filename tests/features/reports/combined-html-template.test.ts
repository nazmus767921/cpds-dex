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

  it("chunks 48 records into exactly 3 pages with 18 records max per page", () => {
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

  it("fits 34 rows into 2 pages with 18 rows per page capacity", () => {
    const payload34: CombinedReportPayload = {
      ...samplePayload,
      rows: Array.from({ length: 34 }, (_, i) => createSampleRow(i + 1)),
    };

    const html = generateCombinedReportHtml(payload34);
    const pageMatches = html.match(/class=["'][^"']*report-page[^"']*["']/g);
    expect(pageMatches?.length).toBe(2);
    expect(html).toContain(">৩৪<");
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

  it("renders custom reportTitle when provided in metadata", () => {
    const customPayload: CombinedReportPayload = {
      ...samplePayload,
      metadata: {
        ...samplePayload.metadata,
        reportTitle: "বিশেষ আনসার দলের ব্যাজ তালিকা ২০২৬",
      },
      rows: [createSampleRow(1)],
    };

    const html = generateCombinedReportHtml(customPayload);
    expect(html).toContain("বিশেষ আনসার দলের ব্যাজ তালিকা ২০২৬");
  });

  it("applies the updated PDF layout rules (single-line metadata, no divider, bottom footer, Bengali date, invocations spacing, no dashed line, clean page break)", () => {
    const payloadWithIsoDate: CombinedReportPayload = {
      ...samplePayload,
      metadata: {
        ...samplePayload.metadata,
        reportDate: "2026-11-04",
      },
    };

    const html = generateCombinedReportHtml(payloadWithIsoDate);

    // Rule 1 & 2: Single-line nowrap and no divider line under metadata
    expect(html).toContain("white-space: nowrap;");
    expect(html).toContain("flex: 2.2;");
    expect(html).toContain("flex: 1.1;");
    expect(html).toContain("flex: 0.7;");
    expect(html).not.toContain("border-bottom: 1.5px solid #000;");

    // Rule 3: Footer positioned at the page bottom respecting margins and dashed line removed
    expect(html).toContain("margin: 8mm 8mm 8mm 8mm;");
    expect(html).toContain("height: 279mm;");
    expect(html).toContain("margin-top: auto;");
    expect(html).toContain("padding-bottom: 1.5mm;");
    expect(html).not.toContain("border-top: 1px dashed #000;");

    // Clean page break without bleed
    expect(html).toContain("overflow: hidden;");
    expect(html).toContain("break-before: page;");
    expect(html).toContain("break-after: page;");

    // Balanced column widths and padding to avoid row expansion overflow
    expect(html).toContain(".col-id, .col-code { width: 17%; }");
    expect(html).toContain(".col-name, .col-phone { width: 23%; }");
    expect(html).toContain(".col-mother, .col-father { width: 23%; }");
    expect(html).toContain(".col-sign, .col-date { width: 15%; }");
    expect(html).toContain("padding: 3px 2px;");

    // Rule 4: Date converted to Bengali digits
    expect(html).toContain("০৪/১১/২০২৬");
    expect(html).not.toContain("2026-11-04");

    // Rule 5: Balanced space below invocations and top headroom to prevent diacritic clipping
    expect(html).toContain("margin-bottom: 12px;");
    expect(html).toContain("line-height: 1.6;");
    expect(html).toContain("padding-top: 4px;");
  });

  it("renders default footer designation and omits footer block when reportFooter is empty string", () => {
    // 1. Default footer
    const defaultHtml = generateCombinedReportHtml(samplePayload);
    expect(defaultHtml).toContain("signature-designation");
    expect(defaultHtml).toContain("উপ-প্রধান/সহকারী উপ-প্রধান");

    // 2. Custom footer
    const customHtml = generateCombinedReportHtml({
      ...samplePayload,
      metadata: {
        ...samplePayload.metadata,
        reportFooter: "কমান্ড্যান্ট / সহ-কমান্ড্যান্ট",
      },
    });
    expect(customHtml).toContain("কমান্ড্যান্ট / সহ-কমান্ড্যান্ট");

    // 3. Cleared/empty footer
    const emptyHtml = generateCombinedReportHtml({
      ...samplePayload,
      metadata: {
        ...samplePayload.metadata,
        reportFooter: "",
      },
    });
    expect(emptyHtml).not.toContain('<div class="signature-designation">');
    expect(emptyHtml).not.toContain('<footer class="report-footer">');
  });

  it("respects footerOnAllPages switch across multi-page combined reports", () => {
    // Generate 36 rows = 2 pages (18 rows per page)
    const multiPageRows = Array.from({ length: 36 }, (_, i) => ({
      ...samplePayload.rows[0],
      serialNo: i + 1,
      serialNoBn: `${i + 1}`,
      name: `Person ${i + 1}`,
    }));

    // 1. footerOnAllPages = true (default) -> footer appears on all pages
    const allPagesHtml = generateCombinedReportHtml({
      ...samplePayload,
      rows: multiPageRows,
      metadata: {
        ...samplePayload.metadata,
        reportFooter: "কমান্ড্যান্ট",
        footerOnAllPages: true,
      },
    });
    const matchesAll = allPagesHtml.match(/<footer class="report-footer">/g);
    expect(matchesAll?.length).toBe(2);

    // 2. footerOnAllPages = false -> footer appears ONLY on the last page
    const lastPageOnlyHtml = generateCombinedReportHtml({
      ...samplePayload,
      rows: multiPageRows,
      metadata: {
        ...samplePayload.metadata,
        reportFooter: "কমান্ড্যান্ট",
        footerOnAllPages: false,
      },
    });
    const matchesLast = lastPageOnlyHtml.match(/<footer class="report-footer">/g);
    expect(matchesLast?.length).toBe(1);
  });
});
