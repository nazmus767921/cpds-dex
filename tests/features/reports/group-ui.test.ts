import { describe, expect, it, vi } from "vitest";
import React from "react";
import { renderToString } from "react-dom/server";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ refresh: vi.fn(), push: vi.fn(), replace: vi.fn() }),
  usePathname: () => "/groups/group-1",
  useSearchParams: () => new URLSearchParams(),
}));

import { GroupReportPreviewTable } from "@/features/reports/components/group-report-preview-table";
import { GroupReadinessCard } from "@/features/reports/components/group-readiness-card";
import type { GroupReportPayload } from "@/domain/reports/types";

describe("Group Report UI Components (Phase 7)", () => {
  const samplePayload: GroupReportPayload = {
    groupId: "group-1",
    groupName: "Group Alpha",
    exportSlug: "2-nazmus_sakib",
    leader: {
      id: "leader-1",
      name: "Nazmus Sakib",
      badgeNo: "16/2",
    },
    assistantLeader: {
      id: "asst-1",
      name: "Hasan Ali",
      badgeNo: "16/50",
    },
    totalMembers: 2,
    issues: [
      {
        code: "GROUP_MISSING_ASSISTANT_LEADER",
        severity: "warning",
        messageBn: "গ্রুপের সহকারী গ্রুপ লিডার নির্ধারিত নেই।",
        messageEn: "Group does not have an assigned assistant group leader.",
      },
    ],
    metadata: {
      eventName: "জলসায়ে ওরস পাক",
      divisionName: "ঢাকা",
      locationName: "মাঠ",
      reportDate: "০১/১১/২০২৬",
    },
    rows: [
      {
        serialNo: 1,
        serialNoBn: "১",
        personId: "asst-1",
        name: "Hasan Ali",
        badgeNo: "১৬/৫০",
        badgeTypeLabel: "লাল",
        ansarId: "ANS-50",
        codeNo: "C-50",
        phone: "01700000050",
        fatherName: "Father 50",
        motherName: "Mother 50",
        membershipRole: "assistant_group_leader",
        signature: null,
        reportDate: null,
        remarks: null,
      },
      {
        serialNo: 2,
        serialNoBn: "২",
        personId: "member-1",
        name: "Karim Ullah",
        badgeNo: "১৬/২",
        badgeTypeLabel: "লাল",
        ansarId: "ANS-02",
        codeNo: "C-02",
        phone: "01700000002",
        fatherName: "Father 02",
        motherName: "Mother 02",
        membershipRole: "regular_member",
        signature: null,
        reportDate: null,
        remarks: null,
      },
    ],
  };

  it("renders GroupReportPreviewTable with roster rows and exclude leader", () => {
    const html = renderToString(
      React.createElement(GroupReportPreviewTable, { rows: samplePayload.rows })
    );

    expect(html).toContain("Hasan Ali");
    expect(html).toContain("১৬/৫০");
    expect(html).toContain("Karim Ullah");
    expect(html).toContain("১৬/২");
    expect(html).toContain("লাল");
    expect(html).toContain("C-50");
    expect(html).toContain("C-02");

    // Leader is NOT in table rows
    expect(html).not.toContain("Nazmus Sakib");
    // Signature and Remarks placeholder columns removed
    expect(html).not.toContain("স্বাক্ষর");
    expect(html).not.toContain("মন্তব্য");
    // Assistant badge removed
    expect(html).not.toContain("সহকারী লিডার");
    // Row styling contains primary border accent
    expect(html).toContain("border-l-primary");
  });

  it("renders drag handle and action button when canManage is true", () => {
    const html = renderToString(
      React.createElement(GroupReportPreviewTable, {
        rows: samplePayload.rows,
        canManage: true,
        groupId: "group-1",
      })
    );

    expect(html).toContain("ক্রম পরিবর্তন");
    expect(html).toContain("আরও অপশন");
  });

  it("renders GroupReadinessCard with leader info, export slug, and warnings", () => {
    const html = renderToString(
      React.createElement(GroupReadinessCard, { payload: samplePayload })
    );

    // Leader info displayed for administration reference in UI
    expect(html).toContain("Nazmus Sakib");
    expect(html).toContain("2-nazmus_sakib");
    // Warning banner displayed
    expect(html).toContain("গ্রুপের সহকারী গ্রুপ লিডার নির্ধারিত নেই।");
  });

  it("renders GroupReportPreviewTable with departmentBadgePrefix prop", () => {
    const html = renderToString(
      React.createElement(GroupReportPreviewTable, {
        rows: samplePayload.rows,
        canEdit: true,
        canManage: true,
        groupId: "group-1",
        departmentBadgePrefix: "১৭/",
      })
    );

    expect(html).toContain("ব্যাজ নং");
    expect(html).toContain("১৬/৫০");
  });
});
