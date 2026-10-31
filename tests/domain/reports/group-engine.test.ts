import { describe, expect, it } from "vitest";
import {
  buildAllGroupsReportPayload,
  buildGroupReportPayload,
  sanitizeExcelSheetName,
  validateGroupReportReadiness,
} from "@/domain/reports/group-engine";
import type { RawGroupReportData } from "@/domain/reports/types";

describe("Group Report Engine (Phase 7 Domain Rules)", () => {
  const sampleGroup: RawGroupReportData = {
    id: "group-1",
    name: "Group Alpha",
    leader: {
      id: "leader-1",
      name: "Nazmus Sakib",
      badgeNo: "16/2",
    },
    exportSlugOverride: null,
    members: [
      {
        id: "member-2",
        personId: "member-2",
        name: "Abdur Rahim",
        badgeNo: "১৬/১০",
        ansarId: "ANS-10",
        codeNo: "C-10",
        phone: "01700000010",
        fatherName: "Father 10",
        motherName: "Mother 10",
        membershipRole: "regular_member",
      },
      {
        id: "asst-1",
        personId: "asst-1",
        name: "Md. Hasan",
        badgeNo: "১৬/৫০", // Higher badge number, but assistant group leader!
        ansarId: "ANS-50",
        codeNo: "C-50",
        phone: "01700000050",
        fatherName: "Father 50",
        motherName: "Mother 50",
        membershipRole: "assistant_group_leader",
      },
      {
        id: "member-1",
        personId: "member-1",
        name: "Karim Ullah",
        badgeNo: "১৬/২",
        ansarId: "ANS-02",
        codeNo: "C-02",
        phone: "01700000002",
        fatherName: "Father 02",
        motherName: "Mother 02",
        membershipRole: "regular_member",
      },
    ],
  };

  it("strictly excludes the group leader from report rows", () => {
    const payload = buildGroupReportPayload(sampleGroup);
    const rowPersonIds = payload.rows.map((r) => r.personId);
    expect(rowPersonIds).not.toContain("leader-1");
    expect(payload.leader?.name).toBe("Nazmus Sakib");
    expect(payload.rows.length).toBe(3);
  });

  it("strictly places assistant group leader in Row 1 with serial 1 / ১", () => {
    const payload = buildGroupReportPayload(sampleGroup);
    const firstRow = payload.rows[0];
    expect(firstRow.personId).toBe("asst-1");
    expect(firstRow.membershipRole).toBe("assistant_group_leader");
    expect(firstRow.serialNo).toBe(1);
    expect(firstRow.serialNoBn).toBe("১");
    expect(firstRow.badgeTypeLabel).toBe("লাল");
  });

  it("sorts remaining members ascending by natural badge number", () => {
    const payload = buildGroupReportPayload(sampleGroup);
    // Row 0: asst-1 (badge ১৬/৫০)
    // Row 1: member-1 (badge ১৬/২ -> segment 2)
    // Row 2: member-2 (badge ১৬/১০ -> segment 10)
    expect(payload.rows[1].personId).toBe("member-1");
    expect(payload.rows[1].serialNo).toBe(2);
    expect(payload.rows[1].serialNoBn).toBe("২");

    expect(payload.rows[2].personId).toBe("member-2");
    expect(payload.rows[2].serialNo).toBe(3);
    expect(payload.rows[2].serialNoBn).toBe("৩");
  });

  it("computes exportSlug matching the confirmed specification (2-nazmus_sakib)", () => {
    const payload = buildGroupReportPayload(sampleGroup);
    expect(payload.exportSlug).toBe("2-nazmus_sakib");
  });

  it("validates readiness and reports warnings for missing assistant leader", () => {
    const groupWithoutAsst: RawGroupReportData = {
      ...sampleGroup,
      members: sampleGroup.members.filter(
        (m) => m.membershipRole !== "assistant_group_leader"
      ),
    };
    const issues = validateGroupReportReadiness(groupWithoutAsst);
    expect(issues.some((i) => i.code === "GROUP_MISSING_ASSISTANT_LEADER")).toBe(
      true
    );
  });

  describe("Excel sheet name sanitization & collision resolution", () => {
    it("preserves valid slugs within 31 characters", () => {
      const existing = new Set<string>();
      const name = sanitizeExcelSheetName("2-nazmus_sakib", existing);
      expect(name).toBe("2-nazmus_sakib");
      expect(existing.has("2-nazmus_sakib")).toBe(true);
    });

    it("strips illegal Excel characters: \\ / ? * [ ] :", () => {
      const existing = new Set<string>();
      const name = sanitizeExcelSheetName("sheet/with*illegal:chars?[test]", existing);
      expect(name).not.toMatch(/[\\/?*[\]:]/);
      expect(existing.has(name)).toBe(true);
    });

    it("truncates names longer than 31 characters while preserving uniqueness", () => {
      const existing = new Set<string>();
      const longName = "very_long_group_export_slug_that_exceeds_thirty_one_characters";
      const name = sanitizeExcelSheetName(longName, existing);
      expect(name.length).toBeLessThanOrEqual(31);
      expect(existing.has(name)).toBe(true);
    });

    it("resolves sheet name collisions deterministically with suffixes (-2, -3)", () => {
      const existing = new Set<string>();
      const name1 = sanitizeExcelSheetName("group_roster", existing);
      const name2 = sanitizeExcelSheetName("group_roster", existing);
      const name3 = sanitizeExcelSheetName("group_roster", existing);

      expect(name1).toBe("group_roster");
      expect(name2).toBe("group_roster-2");
      expect(name3).toBe("group_roster-3");
      expect(existing.size).toBe(3);
    });
  });

  describe("buildAllGroupsReportPayload", () => {
    it("aggregates multiple groups, resolving sheet names across groups", () => {
      const group2: RawGroupReportData = {
        id: "group-2",
        name: "Group Beta",
        leader: {
          id: "leader-2",
          name: "Nazmus Sakib", // Same name & badge collision test
          badgeNo: "16/2",
        },
        members: [],
      };

      const result = buildAllGroupsReportPayload([sampleGroup, group2]);
      expect(result.totalGroups).toBe(2);
      expect(result.groups[0].exportSlug).toBe("2-nazmus_sakib");
      expect(result.groups[1].exportSlug).toBe("2-nazmus_sakib-2");
    });
  });
});
