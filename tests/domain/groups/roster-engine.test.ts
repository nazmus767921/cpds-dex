import { describe, expect, it } from "vitest";
import {
  computeGroupExportSlug,
  sortRosterMembers,
  validateMembershipEligibility,
  type RosterMemberItem,
} from "@/domain/groups/roster-engine";

describe("roster-engine", () => {
  describe("sortRosterMembers", () => {
    it("places assistant group leader first and sorts remaining members naturally by badge number", () => {
      const input: RosterMemberItem[] = [
        {
          id: "m1",
          personId: "p1",
          name: "রফিক",
          badgeNo: "১৬/১০",
          membershipRole: "regular_member",
        },
        {
          id: "m2",
          personId: "p2",
          name: "করিম",
          badgeNo: "১৬/২",
          membershipRole: "regular_member",
        },
        {
          id: "m3",
          personId: "p3",
          name: "সহকারী লিডার",
          badgeNo: "১৬/৫",
          membershipRole: "assistant_group_leader",
        },
        {
          id: "m4",
          personId: "p4",
          name: "জাব্বার",
          badgeNo: "১৬/১",
          membershipRole: "regular_member",
        },
      ];

      const sorted = sortRosterMembers(input);

      // Assistant leader must be first
      expect(sorted[0].id).toBe("m3");
      expect(sorted[0].membershipRole).toBe("assistant_group_leader");

      // Remaining members sorted naturally: ১৬/১, ১৬/২, ১৬/১০
      expect(sorted[1].id).toBe("m4");
      expect(sorted[1].badgeNo).toBe("১৬/১");
      expect(sorted[2].id).toBe("m2");
      expect(sorted[2].badgeNo).toBe("১৬/২");
      expect(sorted[3].id).toBe("m1");
      expect(sorted[3].badgeNo).toBe("১৬/১০");
    });

    it("handles groups where assistant group leader has not been designated yet", () => {
      const input: RosterMemberItem[] = [
        {
          id: "m1",
          personId: "p1",
          name: "রফিক",
          badgeNo: "16/10",
          membershipRole: "regular_member",
        },
        {
          id: "m2",
          personId: "p2",
          name: "করিম",
          badgeNo: "16/2",
          membershipRole: "regular_member",
        },
      ];

      const sorted = sortRosterMembers(input);
      expect(sorted).toHaveLength(2);
      expect(sorted[0].badgeNo).toBe("16/2");
      expect(sorted[1].badgeNo).toBe("16/10");
    });

    it("places members without badge numbers at the end", () => {
      const input: RosterMemberItem[] = [
        {
          id: "m1",
          personId: "p1",
          name: "সদস্য নো-ব্যাজ",
          badgeNo: null,
          membershipRole: "regular_member",
        },
        {
          id: "m2",
          personId: "p2",
          name: "সদস্য ব্যাজ",
          badgeNo: "১",
          membershipRole: "regular_member",
        },
      ];

      const sorted = sortRosterMembers(input);
      expect(sorted[0].id).toBe("m2");
      expect(sorted[1].id).toBe("m1");
    });
  });

  describe("computeGroupExportSlug", () => {
    it("generates default export slug '2-nazmus_sakib' from badge '16/2' and name 'Nazmus Sakib'", () => {
      const slug = computeGroupExportSlug("16/2", "Nazmus Sakib");
      expect(slug).toBe("2-nazmus_sakib");
    });

    it("converts Bengali numerals in badge to ascii for export slug", () => {
      const slug = computeGroupExportSlug("১৬/২", "Nazmus Sakib");
      expect(slug).toBe("2-nazmus_sakib");
    });

    it("uses exportSlugOverride when provided", () => {
      const slug = computeGroupExportSlug("16/2", "Nazmus Sakib", "custom-slug-1");
      expect(slug).toBe("custom-slug-1");
    });

    it("handles badge without slash prefix cleanly", () => {
      const slug = computeGroupExportSlug("৫", "Md Karim");
      expect(slug).toBe("5-md_karim");
    });

    it("handles missing badge number by defaulting to sanitized name", () => {
      const slug = computeGroupExportSlug(null, "Nazmus Sakib");
      expect(slug).toBe("nazmus_sakib");
    });
  });

  describe("validateMembershipEligibility", () => {
    const activeLeaderIds = new Set(["leader-1", "leader-2"]);
    const personActiveGroupMap = new Map([
      ["member-in-group-a", "group-a"],
    ]);

    it("rejects person if they are the current group's leader", () => {
      const result = validateMembershipEligibility(
        "leader-1",
        "leader-1",
        activeLeaderIds,
        personActiveGroupMap
      );
      expect(result.eligible).toBe(false);
      expect(result.reason).toContain("গ্রুপ লিডার");
    });

    it("rejects person if they are an active leader of another group", () => {
      const result = validateMembershipEligibility(
        "leader-2",
        "leader-1",
        activeLeaderIds,
        personActiveGroupMap
      );
      expect(result.eligible).toBe(false);
      expect(result.reason).toContain("গ্রুপ লিডার");
    });

    it("rejects person if already active in another group", () => {
      const result = validateMembershipEligibility(
        "member-in-group-a",
        "leader-1",
        activeLeaderIds,
        personActiveGroupMap
      );
      expect(result.eligible).toBe(false);
      expect(result.reason).toContain("ইতিমধ্যে");
    });

    it("allows unassigned person who is not a leader", () => {
      const result = validateMembershipEligibility(
        "fresh-person-id",
        "leader-1",
        activeLeaderIds,
        personActiveGroupMap
      );
      expect(result.eligible).toBe(true);
      expect(result.reason).toBeUndefined();
    });

    it("rejects person if designation is deputy_head or assistant_deputy_head", () => {
      const resDeputy = validateMembershipEligibility(
        "deputy-1",
        "leader-1",
        activeLeaderIds,
        personActiveGroupMap,
        "deputy_head"
      );
      expect(resDeputy.eligible).toBe(false);
      expect(resDeputy.reason).toContain("উপ-প্রধান বা সহকারী উপ-প্রধান কোনো গ্রুপের সদস্য হতে পারেন না");

      const resAsstDeputy = validateMembershipEligibility(
        "asst-deputy-1",
        "leader-1",
        activeLeaderIds,
        personActiveGroupMap,
        "assistant_deputy_head"
      );
      expect(resAsstDeputy.eligible).toBe(false);
      expect(resAsstDeputy.reason).toContain("উপ-প্রধান বা সহকারী উপ-প্রধান কোনো গ্রুপের সদস্য হতে পারেন না");
    });
  });
});
