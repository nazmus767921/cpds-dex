import { describe, expect, it, vi } from "vitest";
import React from "react";
import { renderToString } from "react-dom/server";
import GroupsWorkspaceLayout from "@/app/(dashboard)/groups/(workspace)/layout";
import { GroupLeadersSidebarLoader } from "@/features/groups/components/group-leaders-sidebar-loader";

// Mock listGroups
vi.mock("@/features/groups/services/group-service", () => ({
  listGroups: vi.fn().mockResolvedValue([
    {
      id: "group-1",
      sortOrder: 1,
      leader: {
        id: "l-1",
        fullName: "মোঃ রফিক",
        badgeNoOriginal: "১৬/১",
      },
      memberCount: 5,
    },
  ]),
}));

// Mock next/cache for "use cache: private" helpers
vi.mock("next/cache", () => ({
  cacheLife: vi.fn(),
  cacheTag: vi.fn(),
}));

// Mock next/server connection
vi.mock("next/server", () => ({
  connection: vi.fn().mockResolvedValue(undefined),
}));

describe("GroupsWorkspaceLayout", () => {
  it("renders children alongside persistent GroupLeadersSidebar", async () => {
    const Component = GroupsWorkspaceLayout({
      children: <div data-testid="detail-child">Group 1 Detail Content</div>,
    });

    const html = renderToString(Component);
    expect(html).toContain("Group 1 Detail Content");

    const SidebarComponent = await GroupLeadersSidebarLoader();
    const sidebarHtml = renderToString(SidebarComponent);
    expect(sidebarHtml).toContain("গ্রুপ লিডার নেভিগেশন");
    expect(sidebarHtml).toContain("মোঃ রফিক");
  });
});
