import { describe, expect, it } from "vitest";
import React from "react";
import { renderToString } from "react-dom/server";
import { CombinedReportPreviewTable } from "@/features/reports/components/combined-report-preview-table";
import type { CombinedReportRow } from "@/domain/reports/types";
import { enToBnDigits } from "@/domain/reports/badge-type-mapper";

describe("CombinedReportPreviewTable - TanStack Virtual Integration", () => {
  const generateRows = (count: number): CombinedReportRow[] =>
    Array.from({ length: count }, (_, i) => ({
      serialNo: i + 1,
      serialNoBn: enToBnDigits(i + 1),
      personId: `person-${i + 1}`,
      badgeNoOriginal: `১৬/${i + 1}`,
      badgeTypeLabel: i === 0 ? "সবুজ" : "লাল",
      ansarId: `ANSAR-${100 + i}`,
      codeNo: `CODE-${100 + i}`,
      name: `সদস্য ${i + 1}`,
      phone: `017000000${String(i % 100).padStart(2, "0")}`,
      motherName: "রাহেলা বেগম",
      fatherName: "আব্দুল করিম",
      designationNameBn: i === 0 ? "উপ-প্রধান" : "আনসার",
      tier: i === 0 ? "deputy_head" : "group_member",
      signature: "",
      reportDate: "2026-03-29",
      remarks: "",
    }));

  it("virtualizes large lists with sticky table header, Bengali tier counts, and no bottom footer bar", () => {
    const rows = generateRows(100);
    const html = renderToString(
      <CombinedReportPreviewTable rows={rows} hideExportDialog />
    );

    // Sticky table header
    expect(html).toContain("sticky top-0");
    // Fixed table layout
    expect(html).toContain("table-fixed");
    // Renders virtualized rows
    expect(html).toContain("সদস্য 1");
    expect(html).toContain("১৬/1");
    // Renders Bengali counts on tier tabs
    expect(html).toContain("সকল স্তর (১০০)");
    expect(html).toContain("উপ-প্রধান (১)");
    expect(html).toContain("আনসার (৯৯)");
    // Does not render old bottom footer summary
    expect(html).not.toContain("ধারাবাহিক ক্রমিক নম্বর:");
  });

  it("renders empty state cleanly while keeping top controls when rows is empty", () => {
    const html = renderToString(
      <CombinedReportPreviewTable rows={[]} hideExportDialog />
    );

    expect(html).toContain("সম্মিলিত তালিকায় কোনো আনসার অন্তর্ভুক্ত নেই");
    expect(html).toContain("সকল স্তর (০)");
  });
});
