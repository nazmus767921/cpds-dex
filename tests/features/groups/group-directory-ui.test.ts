import { describe, expect, it, vi } from "vitest";
import React from "react";
import { renderToString } from "react-dom/server";
import { GroupDirectoryTable } from "@/features/groups/components/group-directory-table";
import type { GroupListItem } from "@/features/groups/services/group-service";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ refresh: vi.fn(), push: vi.fn(), replace: vi.fn() }),
  usePathname: () => "/groups",
  useSearchParams: () => new URLSearchParams(),
}));

vi.mock("sonner", () => ({
  toast: {
    success: vi.fn(),
    error: vi.fn(),
  },
}));

describe("GroupDirectoryTable UI Component", () => {
  const mockGroups: GroupListItem[] = [
    {
      id: "g-1",
      leaderPersonId: "p-1",
      exportSlugOverride: null,
      sortOrder: 0,
      status: "active",
      createdAt: new Date("2026-01-01"),
      updatedAt: new Date("2026-01-01"),
      leader: {
        id: "p-1",
        fullName: "মোহাম্মদ রফিক",
        ansarId: "ANS-1001",
        phone: "01711111111",
        badgeNoOriginal: "১৬/১",
        badgeSortKey: "0001",
      },
      assistantLeader: {
        id: "m-1",
        personId: "p-2",
        fullName: "আব্দুল করিম",
        ansarId: "ANS-1002",
        phone: "01722222222",
        badgeNoOriginal: "১৬/২",
      },
      memberCount: 8,
      missingBadgeCount: 2,
      computedExportSlug: "16-1-rafiq",
    },
    {
      id: "g-2",
      leaderPersonId: "p-3",
      exportSlugOverride: null,
      sortOrder: 1,
      status: "active",
      createdAt: new Date("2026-01-02"),
      updatedAt: new Date("2026-01-02"),
      leader: {
        id: "p-3",
        fullName: "জালাল উদ্দিন",
        ansarId: "ANS-1003",
        phone: null,
        badgeNoOriginal: "১৬/৩",
        badgeSortKey: "0003",
      },
      assistantLeader: null,
      memberCount: 0,
      missingBadgeCount: 0,
      computedExportSlug: "16-3-jalal",
    },
  ];

  it("renders streamlined table with group leaders and unified filter tabs", () => {
    const html = renderToString(
      React.createElement(GroupDirectoryTable, {
        groups: mockGroups,
        initialFilter: "all",
        canManage: true,
      })
    );

    expect(html).toContain("মোহাম্মদ রফিক");
    expect(html).toContain("জালাল উদ্দিন");
    expect(html).toContain("সহকারী প্রয়োজন");
    expect(html).toContain("আনসার নেই");
    expect(html).toContain("৮<!-- --> জন");
    expect(html).toContain("০<!-- --> জন");
  });

  it("renders drag handle when canManage is true and unfiltered", () => {
    const html = renderToString(
      React.createElement(GroupDirectoryTable, {
        groups: mockGroups,
        initialFilter: "all",
        canManage: true,
      })
    );

    expect(html).toContain("aria-label=\"গ্রুপের ক্রম পরিবর্তন করুন: মোহাম্মদ রফিক\"");
  });

  it("omits drag handle when canManage is false for viewers", () => {
    const html = renderToString(
      React.createElement(GroupDirectoryTable, {
        groups: mockGroups,
        initialFilter: "all",
        canManage: false,
      })
    );

    expect(html).not.toContain("aria-label=\"গ্রুপের ক্রম পরিবর্তন করুন");
  });

  it("removes redundant status column from table header and rows", () => {
    const html = renderToString(
      React.createElement(GroupDirectoryTable, {
        groups: mockGroups,
        initialFilter: "all",
        canManage: true,
      })
    );

    expect(html).not.toContain("<th class=\"text-center text-xs font-bold\">অবস্থা</th>");
    expect(html).not.toContain("প্রস্তুত");
  });

  it("renders empty state with create new group action when groups is empty and canCreate is true", () => {
    const html = renderToString(
      React.createElement(GroupDirectoryTable, {
        groups: [],
        initialFilter: "all",
        canManage: true,
        canCreate: true,
      })
    );

    expect(html).toContain("কোনো গ্রুপ পাওয়া যায়নি");
    expect(html).toContain("নতুন গ্রুপ তৈরি করুন");
  });

  it("omits create new group action when canCreate is false", () => {
    const html = renderToString(
      React.createElement(GroupDirectoryTable, {
        groups: [],
        initialFilter: "all",
        canManage: false,
        canCreate: false,
      })
    );

    expect(html).toContain("কোনো গ্রুপ পাওয়া যায়নি");
    expect(html).not.toContain("নতুন গ্রুপ তৈরি করুন");
  });

  it("renders dedicated 'ব্যাজ নং' column with inline editable cell for leader's badge", () => {
    const groupsWithMissingBadge: GroupListItem[] = [
      ...mockGroups,
      {
        id: "g-3",
        leaderPersonId: "p-4",
        exportSlugOverride: null,
        sortOrder: 2,
        status: "active",
        createdAt: new Date("2026-01-03"),
        updatedAt: new Date("2026-01-03"),
        leader: {
          id: "p-4",
          fullName: "শাহ আলম",
          ansarId: "ANS-1004",
          phone: null,
          badgeNoOriginal: null,
          badgeSortKey: null,
        },
        assistantLeader: null,
        memberCount: 5,
        missingBadgeCount: 1,
        computedExportSlug: "shah-alam",
      },
    ];

    const html = renderToString(
      React.createElement(GroupDirectoryTable, {
        groups: groupsWithMissingBadge,
        initialFilter: "all",
        canManage: true,
        canEditBadge: true,
        departmentBadgePrefix: "১৬/",
      })
    );

    // Verify column header
    expect(html).toContain("ব্যাজ নং");

    // Verify existing badge is rendered in cell
    expect(html).toContain("১৬/১");
    expect(html).toContain("১৬/৩");

    // Verify missing badge renders em-dash placeholder "—"
    expect(html).toContain("—");

    // Verify leader cell no longer has the redundant pill
    expect(html).not.toContain("(ব্যাজ নেই)");
  });
});
