import { describe, expect, it } from "vitest";
import {
  renderAllGroupsHtml,
  renderSingleGroupHtml,
} from "@/features/reports/generators/group-html-template";
import type {
  AllGroupsReportPayload,
  GroupReportPayload,
} from "@/domain/reports/types";

describe("Group HTML/CSS Report Template Engine (Phase 7)", () => {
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
    issues: [],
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

  it("renders single group HTML with Bornomala fonts, table layout, and no leader info in body", () => {
    const html = renderSingleGroupHtml(samplePayload);

    // Font inlining check
    expect(html).toContain("font-family: 'Bornomala'");
    expect(html).toContain("@font-face");

    // Title and invocations check
    expect(html).toContain("বিভাগীয় আনসার ডিভিশনের ব্যাজ বিতরণের নামীয় তালিকা");
    expect(html).toContain("ইয়া আল্লাহ্!");

    // Roster contents check
    expect(html).toContain("Hasan Ali");
    expect(html).toContain("১৬/৫০");
    expect(html).toContain("Karim Ullah");
    expect(html).toContain("লাল");

    // Leader info check: leader name "Nazmus Sakib" must not appear in printed HTML
    expect(html).not.toContain("Nazmus Sakib");
    expect(html).not.toContain("গ্রুপ লিডার");
  });

  it("renders multi-group HTML with page breaks between groups", () => {
    const group2: GroupReportPayload = {
      ...samplePayload,
      groupId: "group-2",
      groupName: "Group Beta",
      exportSlug: "3-kamrul_islam",
      rows: [
        {
          serialNo: 1,
          serialNoBn: "১",
          personId: "asst-2",
          name: "Rafiqul Islam",
          badgeNo: "১৬/৬০",
          badgeTypeLabel: "লাল",
          ansarId: "ANS-60",
          codeNo: "C-60",
          phone: "01700000060",
          fatherName: "Father 60",
          motherName: "Mother 60",
          membershipRole: "assistant_group_leader",
          signature: null,
          reportDate: null,
          remarks: null,
        },
      ],
    };

    const allGroups: AllGroupsReportPayload = {
      groups: [samplePayload, group2],
      totalGroups: 2,
      totalMembers: 3,
      metadata: samplePayload.metadata,
    };

    const html = renderAllGroupsHtml(allGroups);
    expect(html).toContain("Hasan Ali");
    expect(html).toContain("Rafiqul Islam");
    // Verify page container count >= 2
    const pageMatches = html.match(/class="report-page/g);
    expect(pageMatches?.length).toBe(2);
  });

  it("applies the updated PDF layout rules in group templates (single-line metadata, no divider, bottom footer, Bengali date, invocations spacing, no dashed line, clean page break)", () => {
    const groupPayloadWithIsoDate: GroupReportPayload = {
      ...samplePayload,
      metadata: {
        ...samplePayload.metadata!,
        reportDate: "2026-11-04",
      },
    };

    const html = renderSingleGroupHtml(groupPayloadWithIsoDate);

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
    expect(html).toContain(".col-id, .id-cell, .col-code, .code-cell { width: 17%; }");
    expect(html).toContain(".col-name, .name-cell, .col-phone, .phone-cell { width: 23%; }");
    expect(html).toContain(".col-mother, .mother-cell, .col-father, .father-cell { width: 23%; }");
    expect(html).toContain(".col-sign, .signature-cell, .col-date, .date-cell { width: 15%; }");
    expect(html).toContain("padding: 3px 2px;");

    // Rule 4: Date converted to Bengali digits
    expect(html).toContain("০৪/১১/২০২৬");
    expect(html).not.toContain("2026-11-04");

    // Rule 5: Balanced space below invocations and top headroom to prevent diacritic clipping
    expect(html).toContain("margin-bottom: 12px;");
    expect(html).toContain("line-height: 1.6;");
    expect(html).toContain("padding-top: 4px;");
  });
});
