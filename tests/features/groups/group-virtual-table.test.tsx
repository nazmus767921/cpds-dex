import { describe, expect, it, vi } from "vitest";
import React from "react";
import { renderToString } from "react-dom/server";
import { GroupDirectoryTable } from "@/features/groups/components/group-directory-table";
import type { GroupListItem } from "@/features/groups/services/group-service";

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    push: vi.fn(),
    replace: vi.fn(),
  }),
}));

vi.mock("@/features/groups/actions/group-actions", () => ({
  reorderGroupsAction: vi.fn().mockResolvedValue({ success: true }),
}));

describe("GroupDirectoryTable - TanStack Virtual & Pagination", () => {
  const generateGroups = (count: number): GroupListItem[] =>
    Array.from({ length: count }, (_, i) => ({
      id: `group-${i + 1}`,
      leaderPersonId: `leader-${i + 1}`,
      status: "active" as const,
      createdAt: new Date(),
      updatedAt: new Date(),
      sortOrder: i + 1,
      exportSlugOverride: null,
      computedExportSlug: `g${i + 1}`,
      leader: {
        id: `leader-${i + 1}`,
        fullName: `লিডার ${i + 1}`,
        badgeNoOriginal: `১৬/${i + 1}`,
        phone: "01700000000",
        ansarId: "ANSAR-001",
        badgeSortKey: `000${i + 1}`,
      },
      assistantLeader: {
        id: `asst-${i + 1}`,
        personId: `asst-p-${i + 1}`,
        fullName: `সহকারী ${i + 1}`,
        badgeNoOriginal: `১৬/${i + 100}`,
        phone: "01800000000",
        ansarId: "ANSAR-002",
      },
      memberCount: 15,
      missingBadgeCount: 0,

    }));

  it("renders virtualized group table with pinned pagination controls", () => {
    const groups = generateGroups(75);
    const html = renderToString(
      <GroupDirectoryTable groups={groups} canManage={true} />
    );

    // Sticky header
    expect(html).toContain("sticky top-0");
    // Leader rendered
    expect(html).toContain("লিডার 1");
    // Pinned pagination section rendered
    expect(html).toContain("প্রতি পেজে:");
    expect(html).toContain("পূর্ববর্তী");
    expect(html).toContain("পরবর্তী");
  });

  it("displays empty state when filtered groups count is zero", () => {
    const html = renderToString(
      <GroupDirectoryTable groups={[]} canManage={true} />
    );

    expect(html).toContain("কোনো গ্রুপ পাওয়া যায়নি");
  });

  it("sorts groups naturally by leader badge number by default with missing badges last", () => {
    const makeGroup = (id: string, name: string, badge: string | null, sortOrder: number): GroupListItem => ({
      id,
      leaderPersonId: `leader-${id}`,
      status: "active",
      createdAt: new Date(),
      updatedAt: new Date(),
      sortOrder,
      exportSlugOverride: null,
      computedExportSlug: id,
      leader: {
        id: `leader-${id}`,
        fullName: name,
        badgeNoOriginal: badge,
        phone: "01700000000",
        ansarId: `ANSAR-${id}`,
        badgeSortKey: null,
      },
      assistantLeader: null,
      memberCount: 5,
      missingBadgeCount: 0,
    });

    const groups: GroupListItem[] = [
      makeGroup("g-empty", "লিডার ব্যাজহীন", null, 1),
      makeGroup("g-10", "লিডার দশ", "১৬/১০", 2),
      makeGroup("g-2", "লিডার দুই", "১৬/২", 3),
    ];

    const html = renderToString(
      <GroupDirectoryTable groups={groups} canManage={true} />
    );

    expect(html).toContain('aria-sort="ascending"');
    const idxTwo = html.indexOf("লিডার দুই");
    const idxTen = html.indexOf("লিডার দশ");
    const idxEmpty = html.indexOf("লিডার ব্যাজহীন");
    expect(idxTwo).toBeGreaterThan(-1);
    expect(idxTen).toBeGreaterThan(idxTwo);
    expect(idxEmpty).toBeGreaterThan(idxTen);
  });
});
