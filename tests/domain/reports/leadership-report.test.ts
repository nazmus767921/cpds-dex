import { describe, it, expect } from "vitest";
import { buildCombinedReportRows } from "@/domain/reports/combined-engine";
import type { CombinedReportSourcePerson } from "@/domain/reports/types";

describe("Leadership Report Rows Engine", () => {
  const sampleCandidates = [
    {
      id: "p1",
      name: "Deputy Person",
      designationCategory: "deputy_head",
      designationNameBn: "উপ-প্রধান",
      badgeNoOriginal: "১৬/১",
      status: "active",
    },
    {
      id: "p2",
      name: "Assistant Deputy 1",
      designationCategory: "assistant_deputy_head",
      designationPositionOrder: 1,
      designationNameBn: "সহকারী উপ-প্রধান - ১",
      badgeNoOriginal: "১৬/২",
      status: "active",
    },
    {
      id: "p3",
      name: "Group Leader 1",
      designationCategory: "group_leader",
      activeGroupLeaderOfId: "group-1",
      badgeNoOriginal: "১৬/১০",
      status: "active",
    },
    {
      id: "p4",
      name: "Assistant Leader 1",
      activeMembershipGroupId: "group-1",
      activeMembershipRole: "assistant_group_leader",
      badgeNoOriginal: "১৬/১১",
      status: "active",
    },
    {
      id: "p5",
      name: "Regular Member 1",
      activeMembershipGroupId: "group-1",
      activeMembershipRole: "regular_member",
      badgeNoOriginal: "১৬/১২",
      status: "active",
    },
  ] as unknown as CombinedReportSourcePerson[];

  it("includes all 4 tiers when onlyLeadership is false or omitted", () => {
    const rows = buildCombinedReportRows(sampleCandidates);
    expect(rows).toHaveLength(5);
    expect(rows.map((r) => r.tier)).toEqual([
      "deputy_head",
      "assistant_deputy_head",
      "group_leader",
      "group_member",
      "group_member",
    ]);
    expect(rows.map((r) => r.serialNo)).toEqual([1, 2, 3, 4, 5]);
  });

  it("filters to only Tiers 1-3 (deputy, assistant deputies, group leaders) when onlyLeadership is true", () => {
    const rows = buildCombinedReportRows(sampleCandidates, { onlyLeadership: true });
    expect(rows).toHaveLength(3);
    expect(rows.map((r) => r.tier)).toEqual([
      "deputy_head",
      "assistant_deputy_head",
      "group_leader",
    ]);
    expect(rows.map((r) => r.name)).toEqual([
      "Deputy Person",
      "Assistant Deputy 1",
      "Group Leader 1",
    ]);
    expect(rows.map((r) => r.serialNo)).toEqual([1, 2, 3]);
    expect(rows.map((r) => r.serialNoBn)).toEqual(["১", "২", "৩"]);
  });
});
