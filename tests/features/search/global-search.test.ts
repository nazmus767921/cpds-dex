import { describe, it, expect, vi, beforeEach } from "vitest";
import { globalSearchAction } from "@/features/search/actions/global-search-actions";
import * as auth from "@/server/auth";

vi.mock("@/server/auth", () => ({
  getCurrentActor: vi.fn(),
}));

vi.mock("@/server/authorization", () => ({
  assertAuthenticatedActor: vi.fn((actor) => {
    if (!actor) throw new Error("Unauthorized");
    return actor;
  }),
}));

vi.mock("@/server/db", () => {
  return {
    db: {
      select: vi.fn().mockReturnValue({
        from: vi.fn().mockReturnValue({
          where: vi.fn().mockReturnValue({
            orderBy: vi.fn().mockReturnValue({
              limit: vi.fn().mockResolvedValue([
                {
                  id: "p1",
                  fullName: "রহিম উদ্দিন",
                  ansarId: "001234",
                  badgeNoOriginal: "১৬/১",
                  phone: "01711223344",
                },
              ]),
            }),
          }),
          innerJoin: vi.fn().mockImplementation(() => {
            const chain = {
              leftJoin: vi.fn().mockImplementation(() => chain),
              where: vi.fn().mockReturnValue({
                orderBy: vi.fn().mockReturnValue({
                  limit: vi.fn().mockResolvedValue([
                    {
                      id: "g1",
                      exportSlugOverride: "গ্রুপ-১",
                      leaderName: "নাজমুস সাকিব",
                      leaderBadge: "১৬/২",
                      assistantName: "করিম মিয়া",
                      assistantBadge: "১৬/৫",
                    },
                  ]),
                }),
              }),
            };
            return chain;
          }),
        }),
      }),
    },
  };
});

describe("globalSearchAction", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(auth.getCurrentActor).mockResolvedValue({
      id: "u1",
      email: "admin@example.com",
      name: "Admin User",
      role: "admin",
      isActive: true,
    });
  });

  it("returns empty results for empty query", async () => {
    const res = await globalSearchAction("   ");
    expect(res).toEqual({ people: [], groups: [] });
  });

  it("returns matched people and groups when query provided", async () => {
    const res = await globalSearchAction("রহিম");
    expect(res.people).toHaveLength(1);
    expect(res.people[0].fullName).toBe("রহিম উদ্দিন");
    expect(res.groups).toHaveLength(1);
    expect(res.groups[0].leaderName).toBe("নাজমুস সাকিব");
  });
});
