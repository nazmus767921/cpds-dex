import { describe, expect, it } from "vitest";
import React from "react";
import { renderToString } from "react-dom/server";
import {
  GroupLeadersNavContent,
  GroupLeadersSidebar,
  GroupLeadersMobileDrawer,
} from "@/features/groups/components/group-leaders-nav";
import type { GroupListItem } from "@/features/groups/services/group-service";

describe("GroupLeadersNav UI Components", () => {
  const mockGroups: GroupListItem[] = [
    {
      id: "group-10",
      leaderPersonId: "leader-10",
      status: "active",
      createdAt: new Date("2026-01-01"),
      updatedAt: new Date("2026-01-01"),
      sortOrder: 10,
      exportSlugOverride: null,
      computedExportSlug: "16-10",
      leader: {
        id: "leader-10",
        fullName: "মোঃ ফারুক হোসেন",
        badgeNoOriginal: "১৬/১০",
        phone: "01710000000",
        ansarId: "ANS-10",
        badgeSortKey: "0010",
      },
      assistantLeader: null,
      memberCount: 12,
      missingBadgeCount: 0,
    },
    {
      id: "group-1",
      leaderPersonId: "leader-1",
      status: "active",
      createdAt: new Date("2026-01-01"),
      updatedAt: new Date("2026-01-01"),
      sortOrder: 1,
      exportSlugOverride: null,
      computedExportSlug: "16-1",
      leader: {
        id: "leader-1",
        fullName: "মোঃ রফিকুল ইসলাম",
        badgeNoOriginal: "১৬/১",
        phone: "01711111111",
        ansarId: "ANS-1",
        badgeSortKey: "0001",
      },
      assistantLeader: null,
      memberCount: 8,
      missingBadgeCount: 0,
    },
    {
      id: "group-2",
      leaderPersonId: "leader-2",
      status: "active",
      createdAt: new Date("2026-01-01"),
      updatedAt: new Date("2026-01-01"),
      sortOrder: 2,
      exportSlugOverride: null,
      computedExportSlug: "16-2",
      leader: {
        id: "leader-2",
        fullName: "মোঃ জামাল উদ্দিন",
        badgeNoOriginal: "১৬/২",
        phone: "01722222222",
        ansarId: "ANS-2",
        badgeSortKey: "0002",
      },
      assistantLeader: null,
      memberCount: 15,
      missingBadgeCount: 0,
    },
  ];

  it("renders group leaders navigation list sorted naturally by badge suffix", () => {
    const html = renderToString(
      <GroupLeadersNavContent groups={mockGroups} activeGroupId="group-1" />
    );

    expect(html).toContain("গ্রুপ তালিকা");
    expect(html).toContain("৩টি"); // Total 3 groups badge
    expect(html).toContain("মোঃ রফিকুল ইসলাম");
    expect(html).toContain("মোঃ জামাল উদ্দিন");
    expect(html).toContain("মোঃ ফারুক হোসেন");

    // Check that 2nd part of badge numbers are extracted and rendered
    expect(html).toContain(">১<");
    expect(html).toContain(">২<");
    expect(html).toContain(">১০<");

    // Natural sort order check: ১৬/১ comes before ১৬/২, which comes before ১৬/১০
    const pos1 = html.indexOf("মোঃ রফিকুল ইসলাম");
    const pos2 = html.indexOf("মোঃ জামাল উদ্দিন");
    const pos10 = html.indexOf("মোঃ ফারুক হোসেন");

    expect(pos1).toBeLessThan(pos2);
    expect(pos2).toBeLessThan(pos10);
  });

  it("highlights the currently active group", () => {
    const html = renderToString(
      <GroupLeadersNavContent groups={mockGroups} activeGroupId="group-2" />
    );

    // Active item has border-l-2 and bg-primary/10
    expect(html).toContain("border-primary");
    expect(html).toContain("href=\"/groups/group-2\"");
  });

  it("renders desktop sidebar with appropriate aria labels", () => {
    const html = renderToString(
      <GroupLeadersSidebar groups={mockGroups} activeGroupId="group-1" />
    );

    expect(html).toContain("aria-label=\"গ্রুপ লিডার নেভিগেশন\"");
    expect(html).toContain("hidden lg:flex");
  });

  it("renders mobile drawer trigger with current leader name and badge suffix", () => {
    const html = renderToString(
      <GroupLeadersMobileDrawer
        groups={mockGroups}
        activeGroupId="group-1"
        currentLeaderName="মোঃ রফিকুল ইসলাম"
        currentBadgeSuffix="১"
      />
    );

    expect(html).toContain("lg:hidden");
    expect(html).toContain("মোঃ রফিকুল ইসলাম");
    expect(html).toContain(">১<");
    expect(html).toContain("৩টি");
  });
});
