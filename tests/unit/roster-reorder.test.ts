import { describe, it, expect } from "vitest";
import { sortRosterMembers, type RosterMemberItem } from "@/domain/groups/roster-engine";

describe("Roster Ordering & Auto-Role Rules", () => {
  it("sorts by explicit sortOrder when present", () => {
    const items: RosterMemberItem[] = [
      {
        id: "m2",
        personId: "p2",
        name: "Abul",
        badgeNo: "1/1",
        membershipRole: "regular_member",
        sortOrder: 1,
      },
      {
        id: "m1",
        personId: "p1",
        name: "Babul",
        badgeNo: "2/1",
        membershipRole: "assistant_group_leader",
        sortOrder: 0,
      },
      {
        id: "m3",
        personId: "p3",
        name: "Kader",
        badgeNo: "1/2",
        membershipRole: "regular_member",
        sortOrder: 2,
      },
    ];

    const sorted = sortRosterMembers(items);
    expect(sorted.map((m) => m.id)).toEqual(["m1", "m2", "m3"]);
    expect(sorted[0].membershipRole).toBe("assistant_group_leader");
  });

  it("handles fallback natural badge sorting when sortOrder is omitted or uniform", () => {
    const items: RosterMemberItem[] = [
      {
        id: "m2",
        personId: "p2",
        name: "Abul",
        badgeNo: "1/2",
        membershipRole: "regular_member",
      },
      {
        id: "m3",
        personId: "p3",
        name: "Kader",
        badgeNo: "1/1",
        membershipRole: "regular_member",
      },
      {
        id: "m1",
        personId: "p1",
        name: "Babul",
        badgeNo: "2/1",
        membershipRole: "assistant_group_leader",
      },
    ];

    const sorted = sortRosterMembers(items);
    expect(sorted[0].id).toBe("m1");
    expect(sorted[1].id).toBe("m3"); // 1/1 before 1/2
    expect(sorted[2].id).toBe("m2");
  });
});
