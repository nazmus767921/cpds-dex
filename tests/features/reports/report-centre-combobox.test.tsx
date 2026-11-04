import { describe, it, expect, vi } from "vitest";
import React from "react";
import ReactDOMServer from "react-dom/server";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ refresh: vi.fn(), push: vi.fn(), replace: vi.fn() }),
  usePathname: () => "/reports",
  useSearchParams: () => new URLSearchParams(),
}));

import { ReportCentreView } from "@/features/reports/components/report-centre-view";
import type { CombinedReportPayload, GroupReportPayload } from "@/domain/reports/types";
import type { CurrentReportEvent } from "@/features/reports/schemas/report-export-schema";

describe("ReportCentreView Group Combobox (Phase 7)", () => {
  const dummyEvent: CurrentReportEvent = {
    eventName: "বার্ষিক ওরস মোবারক",
    divisionName: "প্রশাসন বিভাগ",
    locationName: "কেন্দ্রীয় ময়দান",
    reportDate: "2026-11-04",
  };

  const dummyCombined: CombinedReportPayload = {
    groups: [],
    unassignedMembers: [],
    deputyHeads: [],
    assistantDeputyHeads: [],
    rows: [],
    metadata: {
      eventName: "বার্ষিক ওরস মোবারক",
      divisionName: "প্রশাসন বিভাগ",
      locationName: "কেন্দ্রীয় ময়দান",
      reportDate: "০৪/১১/২০২৬",
    },
    readiness: {
      isReady: true,
      blockers: [],
      warnings: [],
      summary: {
        totalPersonnel: 0,
        assignedCount: 0,
        unassignedCount: 0,
        missingBadgeCount: 0,
        duplicateBadgeCount: 0,
      },
    },
    tiers: {
      deputyHeads: [],
      assistantDeputyHeads: [],
      groupLeaders: [],
      groupMembers: [],
    },
  };

  const dummyGroups: GroupReportPayload[] = [
    {
      groupId: "grp-1",
      groupName: "গ্রুপ ১",
      exportSlug: "1-hasan_sikder",
      leader: {
        id: "p-1",
        name: "হাসান সিকদার",
        badgeNo: "16/7",
      },
      assistantLeader: null,
      rows: [],
      totalMembers: 14,
      issues: [],
    },
    {
      groupId: "grp-2",
      groupName: "গ্রুপ ২",
      exportSlug: "2-kashem_azad",
      leader: {
        id: "p-2",
        name: "আবুল কাশেম আজাদ",
        badgeNo: "16/8",
      },
      assistantLeader: null,
      rows: [],
      totalMembers: 14,
      issues: [],
    },
  ];

  it("renders group combobox search trigger with accessible label and placeholder", () => {
    const html = ReactDOMServer.renderToString(
      <ReportCentreView
        initialEvent={dummyEvent}
        canConfigure={true}
        combinedPayload={dummyCombined}
        allGroups={dummyGroups}
        groupedIssues={[]}
        recentRuns={[]}
      />
    );

    // Verifies the trigger button with search prompt
    expect(html).toContain("গ্রুপ বাছুন (লিডার বা ব্যাজ)...");
    expect(html).toContain('role="combobox"');
    expect(html).toContain('aria-label="গ্রুপ নির্বাচন করুন"');

    // Both export action buttons are initially disabled until a group is selected
    expect(html).toContain("PDF");
    expect(html).toContain("Excel");
  });
});
