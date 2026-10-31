import { describe, expect, it } from "vitest";
import { buildCombinedReportRows } from "@/domain/reports/combined-engine";
import type { CombinedReportSourcePerson } from "@/domain/reports/types";

describe("Combined Report 4-Tier Hierarchy Engine", () => {
  const basePerson: Omit<CombinedReportSourcePerson, "id" | "name"> = {
    ansarId: "1001",
    codeNo: "C-1",
    phone: "01700000000",
    badgeNoOriginal: "10",
    fatherName: "Father",
    motherName: "Mother",
    designationId: null,
    designationCode: null,
    designationNameBn: null,
    designationCategory: null,
    designationPositionOrder: null,
    designationReportPriority: null,
    activeGroupLeaderOfId: null,
    activeMembershipGroupId: null,
    activeMembershipRole: null,
    status: "active",
  };

  it("strictly enforces 4-tier ordering: Deputy -> Asst Deputies -> Group Leaders -> Flat Members", () => {
    const candidates: CombinedReportSourcePerson[] = [
      // Regular member with low badge
      {
        ...basePerson,
        id: "mem-1",
        name: "Abul Member",
        badgeNoOriginal: "১",
        activeMembershipGroupId: "group-1",
        activeMembershipRole: "regular_member",
      },
      // Group leader
      {
        ...basePerson,
        id: "ldr-1",
        name: "Leader Sakib",
        badgeNoOriginal: "১৬/২",
        activeGroupLeaderOfId: "group-1",
      },
      // Assistant Deputy Head 2
      {
        ...basePerson,
        id: "asst-2",
        name: "Asst Deputy Two",
        badgeNoOriginal: "৫০",
        designationCategory: "assistant_deputy_head",
        designationPositionOrder: 2,
        designationNameBn: "সহকারী উপ-প্রধান - ২",
      },
      // Deputy Head
      {
        ...basePerson,
        id: "dep-1",
        name: "Main Deputy",
        badgeNoOriginal: "১০০",
        designationCategory: "deputy_head",
        designationPositionOrder: 1,
        designationNameBn: "উপ-প্রধান",
      },
      // Assistant Deputy Head 1
      {
        ...basePerson,
        id: "asst-1",
        name: "Asst Deputy One",
        badgeNoOriginal: "৯৯",
        designationCategory: "assistant_deputy_head",
        designationPositionOrder: 1,
        designationNameBn: "সহকারী উপ-প্রধান - ১",
      },
      // Assistant group leader
      {
        ...basePerson,
        id: "asst-ldr-1",
        name: "Asst Leader Jamal",
        badgeNoOriginal: "২",
        activeMembershipGroupId: "group-1",
        activeMembershipRole: "assistant_group_leader",
      },
      // Unassigned person (must be completely omitted)
      {
        ...basePerson,
        id: "unassigned-1",
        name: "Unassigned Worker",
        badgeNoOriginal: "০",
      },
    ];

    const rows = buildCombinedReportRows(candidates);

    expect(rows).toHaveLength(6); // 6 included, 1 unassigned omitted

    // Verify Row 1: Deputy Head
    expect(rows[0].tier).toBe("deputy_head");
    expect(rows[0].name).toBe("Main Deputy");
    expect(rows[0].badgeTypeLabel).toBe("সবুজ");
    expect(rows[0].serialNo).toBe(1);
    expect(rows[0].serialNoBn).toBe("১");

    // Verify Row 2: Assistant Deputy Head 1
    expect(rows[1].tier).toBe("assistant_deputy_head");
    expect(rows[1].name).toBe("Asst Deputy One");
    expect(rows[1].badgeTypeLabel).toBe("হলুদ");
    expect(rows[1].serialNo).toBe(2);
    expect(rows[1].serialNoBn).toBe("২");

    // Verify Row 3: Assistant Deputy Head 2
    expect(rows[2].tier).toBe("assistant_deputy_head");
    expect(rows[2].name).toBe("Asst Deputy Two");
    expect(rows[2].badgeTypeLabel).toBe("হলুদ");
    expect(rows[2].serialNo).toBe(3);
    expect(rows[2].serialNoBn).toBe("৩");

    // Verify Row 4: Group Leader
    expect(rows[3].tier).toBe("group_leader");
    expect(rows[3].name).toBe("Leader Sakib");
    expect(rows[3].badgeTypeLabel).toBe("কমলা");
    expect(rows[3].serialNo).toBe(4);
    expect(rows[3].serialNoBn).toBe("৪");

    // Verify Rows 5 & 6: Members sorted naturally by badge number
    // Badge "১" before Badge "২"
    expect(rows[4].tier).toBe("group_member");
    expect(rows[4].name).toBe("Abul Member");
    expect(rows[4].badgeNoOriginal).toBe("১");
    expect(rows[4].badgeTypeLabel).toBe("লাল");
    expect(rows[4].serialNo).toBe(5);
    expect(rows[4].serialNoBn).toBe("৫");

    expect(rows[5].tier).toBe("group_member");
    expect(rows[5].name).toBe("Asst Leader Jamal");
    expect(rows[5].badgeNoOriginal).toBe("২");
    expect(rows[5].badgeTypeLabel).toBe("লাল");
    expect(rows[5].serialNo).toBe(6);
    expect(rows[5].serialNoBn).toBe("৬");
  });

  it("sorts group leaders ascending by natural badge number (Bengali slash notation)", () => {
    const candidates: CombinedReportSourcePerson[] = [
      {
        ...basePerson,
        id: "ldr-3",
        name: "Leader Three",
        badgeNoOriginal: "১৬/১০", // 16/10 should sort AFTER 16/2
        activeGroupLeaderOfId: "group-3",
      },
      {
        ...basePerson,
        id: "ldr-1",
        name: "Leader One",
        badgeNoOriginal: "১৬/১",
        activeGroupLeaderOfId: "group-1",
      },
      {
        ...basePerson,
        id: "ldr-2",
        name: "Leader Two",
        badgeNoOriginal: "১৬/২",
        activeGroupLeaderOfId: "group-2",
      },
    ];

    const rows = buildCombinedReportRows(candidates);

    expect(rows.map((r) => r.badgeNoOriginal)).toEqual(["১৬/১", "১৬/২", "১৬/১০"]);
    expect(rows.map((r) => r.name)).toEqual(["Leader One", "Leader Two", "Leader Three"]);
  });

  it("sorts all members globally in Tier 4 regardless of group assignment", () => {
    const candidates: CombinedReportSourcePerson[] = [
      {
        ...basePerson,
        id: "m-g2-1",
        name: "Group 2 Member with badge 10",
        badgeNoOriginal: "১০",
        activeMembershipGroupId: "group-2",
        activeMembershipRole: "regular_member",
      },
      {
        ...basePerson,
        id: "m-g1-1",
        name: "Group 1 Member with badge 2",
        badgeNoOriginal: "২",
        activeMembershipGroupId: "group-1",
        activeMembershipRole: "regular_member",
      },
      {
        ...basePerson,
        id: "m-g1-asst",
        name: "Group 1 Asst Leader with badge 5",
        badgeNoOriginal: "৫",
        activeMembershipGroupId: "group-1",
        activeMembershipRole: "assistant_group_leader",
      },
    ];

    const rows = buildCombinedReportRows(candidates);

    // Natural badge order: ২ (2) -> ৫ (5) -> ১০ (10)
    // Notice assistant leader has no special priority over regular members in Tier 4
    expect(rows.map((r) => r.badgeNoOriginal)).toEqual(["২", "৫", "১০"]);
    expect(rows.map((r) => r.name)).toEqual([
      "Group 1 Member with badge 2",
      "Group 1 Asst Leader with badge 5",
      "Group 2 Member with badge 10",
    ]);
  });

  it("never duplicates a group leader in the member tier even if assigned to a group roster", () => {
    const candidates: CombinedReportSourcePerson[] = [
      {
        ...basePerson,
        id: "ldr-dup",
        name: "Leader Mistakenly in Roster",
        badgeNoOriginal: "১৬/১",
        activeGroupLeaderOfId: "group-1",
        activeMembershipGroupId: "group-1", // Mistaken membership
        activeMembershipRole: "regular_member",
      },
    ];

    const rows = buildCombinedReportRows(candidates);

    expect(rows).toHaveLength(1);
    expect(rows[0].tier).toBe("group_leader");
    expect(rows[0].badgeTypeLabel).toBe("কমলা");
  });

  it("handles null or empty badge numbers gracefully placing them at the end of their tier", () => {
    const candidates: CombinedReportSourcePerson[] = [
      {
        ...basePerson,
        id: "m-no-badge",
        name: "No Badge Member",
        badgeNoOriginal: null,
        activeMembershipGroupId: "group-1",
        activeMembershipRole: "regular_member",
      },
      {
        ...basePerson,
        id: "m-with-badge",
        name: "Badge Member",
        badgeNoOriginal: "৫",
        activeMembershipGroupId: "group-1",
        activeMembershipRole: "regular_member",
      },
    ];

    const rows = buildCombinedReportRows(candidates);

    expect(rows[0].name).toBe("Badge Member");
    expect(rows[1].name).toBe("No Badge Member");
  });
});
