import { describe, expect, it, vi } from "vitest";
import React from "react";
import { renderToString } from "react-dom/server";
import { CombinedReportView } from "@/features/reports/components/combined-report-view";
import type { CombinedReportPayload, CombinedReportRow } from "@/domain/reports/types";
import { enToBnDigits } from "@/domain/reports/badge-type-mapper";

describe("CombinedReportView - Dedicated Page Component", () => {
  const sampleEvent = {
    eventName: "বার্ষিক সমাবেশ ২০২৬",
    divisionName: "ঢাকা সদর",
    reportDate: "2026-03-29",
    reportTitle: "সম্মিলিত দায়িত্ব বণ্টন তালিকা",
    reportFooter: "",
    departmentBadgePrefix: "১৬/",
  };

  const sampleRow: CombinedReportRow = {
    serialNo: 1,
    serialNoBn: "১",
    personId: "person-1",
    badgeNoOriginal: "১৬/০১",
    badgeTypeLabel: "সবুজ",
    ansarId: "ANSAR-001",
    codeNo: "CODE-001",
    name: "মেজর করিম",
    phone: "01711000000",
    motherName: "রাহেলা বেগম",
    fatherName: "আব্দুল করিম",
    designationNameBn: "উপ-প্রধান",
    tier: "deputy_head",
    signature: "",
    reportDate: "2026-03-29",
    remarks: "",
  };

  const samplePayload: CombinedReportPayload = {
    metadata: {
      eventName: sampleEvent.eventName,
      divisionName: sampleEvent.divisionName,
      reportDate: sampleEvent.reportDate,
      reportTitle: sampleEvent.reportTitle,
      generatedAt: new Date().toISOString(),
    },
    rows: [sampleRow],
    readiness: {
      isReady: false,
      canExport: true,
      totalIncludedRows: 1,
      totalActivePersonnel: 2,
      totalUnassignedPersonnel: 1,
      tierCounts: {
        deputyHead: 1,
        assistantDeputyHead: 0,
        groupLeader: 0,
        groupMember: 0,
      },
      issues: [
        {
          code: "UNASSIGNED_ACTIVE_PERSONNEL",
          severity: "warning",
          personName: "রহিম",
          messageBn: "কর্মী 'রহিম' কোনো গ্রুপে নিযুক্ত নন",
          messageEn: "Personnel Rahim is unassigned",
        },
      ],
    },
  };

  it("renders page header, back button, event details, and separate download buttons", () => {
    const html = renderToString(
      <CombinedReportView
        initialEvent={sampleEvent}
        payload={samplePayload}
      />
    );

    // Title and back button
    expect(html).toContain("সম্মিলিত তালিকা পর্যালোচনা ও ডাউনলোড");
    expect(html).toContain("রিপোর্ট সেন্টারে ফিরুন");
    expect(html).toContain('href="/reports"');

    // Event info
    expect(html).toContain("বার্ষিক সমাবেশ ২০২৬");
    expect(html).toContain("ঢাকা সদর");

    // Separate export buttons
    expect(html).toContain("PDF ডাউনলোড");
    expect(html).toContain("Excel ডাউনলোড");

    // Readiness warning banner
    expect(html).toContain("রিপোর্টে সতর্কতা ও পর্যবেক্ষণ");
    expect(html).toContain("কর্মী &#x27;রহিম&#x27; কোনো গ্রুপে নিযুক্ত নন");

    // Virtual preview table rendered
    expect(html).toContain("মেজর করিম");
  });
});
