import { describe, it, expect, vi } from "vitest";
import React from "react";
import { renderToString } from "react-dom/server";
import { SmartBadgeAssignDialog } from "@/features/groups/components/smart-badge-assign-dialog";
import type { GroupReportRow } from "@/domain/reports/types";

vi.mock("@/components/ui/dialog", () => ({
  Dialog: ({ children, open }: any) => (open ? <div>{children}</div> : null),
  DialogContent: ({ children }: any) => <div>{children}</div>,
  DialogHeader: ({ children }: any) => <div>{children}</div>,
  DialogTitle: ({ children }: any) => <h2>{children}</h2>,
  DialogDescription: ({ children }: any) => <p>{children}</p>,
  DialogFooter: ({ children }: any) => <div>{children}</div>,
}));

vi.mock("@/features/groups/actions/express-checkin-actions", () => ({
  bulkAssignBadgesAction: vi.fn(),
  getActiveOccupiedBadgesAction: vi.fn().mockResolvedValue(["16/2", "16/5"]),
}));

describe("SmartBadgeAssignDialog Component", () => {
  const mockRows: GroupReportRow[] = [
    {
      serialNo: 1,
      serialNoBn: "১",
      id: "m1",
      membershipId: "m1",
      personId: "p1",
      name: "মোহাম্মদ রফিক",
      badgeNo: "16/1",
      badgeTypeLabel: "লাল",
      ansarId: "ANS1",
      codeNo: null,
      phone: null,
      fatherName: null,
      motherName: null,
      membershipRole: "assistant_group_leader",
      signature: null,
      reportDate: null,
      remarks: null,
    },
    {
      serialNo: 2,
      serialNoBn: "২",
      id: "m2",
      membershipId: "m2",
      personId: "p2",
      name: "আব্দুল করিম",
      badgeNo: null, // missing badge
      badgeTypeLabel: "লাল",
      ansarId: "ANS2",
      codeNo: null,
      phone: null,
      fatherName: null,
      motherName: null,
      membershipRole: "regular_member",
      signature: null,
      reportDate: null,
      remarks: null,
    },
  ];

  it("renders dialog with sequence and paste tabs and preview table", () => {
    const html = renderToString(
      <SmartBadgeAssignDialog
        groupId="g1"
        rows={mockRows}
        open={true}
        onOpenChange={() => {}}
      />
    );

    expect(html).toContain("স্মার্ট ব্যাজ নম্বর বরাদ্দ");
    expect(html).toContain("স্বয়ংক্রিয় ক্রম (Sequence)");
    expect(html).toContain("তালিকা পেস্ট (Paste List)");
    expect(html).toContain("অনুপস্থিত / বাদ পড়া নম্বর");
    expect(html).toContain("মোহাম্মদ রফিক");
    expect(html).toContain("আব্দুল করিম");
    expect(html).toContain("শুধু পরিবর্তন");
    expect(html).toContain("অনুপস্থিত ১ জনের জন্য স্বয়ংক্রিয় ক্রম");
  });

  it("auto-detects prefix from existing member badges and renders suggested next number", () => {
    const customPrefixRows: GroupReportRow[] = [
      {
        ...mockRows[0],
        badgeNo: "০৩/১২",
      },
      {
        ...mockRows[1],
        badgeNo: null,
      },
    ];

    const html = renderToString(
      <SmartBadgeAssignDialog
        groupId="g3"
        rows={customPrefixRows}
        open={true}
        onOpenChange={() => {}}
      />
    );

    // Auto-detected prefix should match '০৩/'
    expect(html).toContain('value="০৩/"');
    expect(html).toContain("প্রস্তাবিত:");
  });
});
