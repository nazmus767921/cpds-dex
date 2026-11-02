import { describe, expect, it } from "vitest";
import { validateCombinedReportReadiness } from "@/domain/reports/readiness-validator";
import type { CombinedReportSourcePerson } from "@/domain/reports/types";

describe("Combined Report Readiness Validator", () => {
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

  it("flags unassigned active personnel as warnings and excludes them from included rows", () => {
    const candidates: CombinedReportSourcePerson[] = [
      {
        ...basePerson,
        id: "p1",
        name: "Deputy",
        badgeNoOriginal: "১",
        designationCategory: "deputy_head",
        designationNameBn: "উপ-প্রধান",
        designationPositionOrder: 1,
      },
      {
        ...basePerson,
        id: "p2",
        name: "Group Member",
        badgeNoOriginal: "২",
        activeMembershipGroupId: "group-1",
        activeMembershipRole: "regular_member",
      },
      {
        ...basePerson,
        id: "p3",
        name: "Unassigned Person",
        badgeNoOriginal: "৩",
        // Not deputy, not assistant deputy, not group leader, no group membership
      },
    ];

    const result = validateCombinedReportReadiness(candidates);

    expect(result.totalActivePersonnel).toBe(3);
    expect(result.totalIncludedRows).toBe(2);
    expect(result.totalUnassignedPersonnel).toBe(1);
    expect(result.issues).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          code: "UNASSIGNED_ACTIVE_PERSONNEL",
          severity: "warning",
          personId: "p3",
          personName: "Unassigned Person",
        }),
      ])
    );
  });

  it("flags missing badge numbers among included rows", () => {
    const candidates: CombinedReportSourcePerson[] = [
      {
        ...basePerson,
        id: "p1",
        name: "Member without Badge",
        badgeNoOriginal: "",
        activeMembershipGroupId: "group-1",
        activeMembershipRole: "regular_member",
      },
    ];

    const result = validateCombinedReportReadiness(candidates);

    expect(result.totalIncludedRows).toBe(1);
    expect(result.issues).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          code: "MISSING_BADGE_NUMBER",
          severity: "warning",
          personId: "p1",
        }),
      ])
    );
  });

  it("flags duplicate badge numbers among included rows (Bengali and ASCII equivalents)", () => {
    const candidates: CombinedReportSourcePerson[] = [
      {
        ...basePerson,
        id: "p1",
        name: "Member 1",
        badgeNoOriginal: "১৬/২",
        activeMembershipGroupId: "group-1",
        activeMembershipRole: "regular_member",
      },
      {
        ...basePerson,
        id: "p2",
        name: "Member 2",
        badgeNoOriginal: "16/2", // Duplicate of ১৬/২
        activeMembershipGroupId: "group-2",
        activeMembershipRole: "regular_member",
      },
    ];

    const result = validateCombinedReportReadiness(candidates);

    expect(result.totalIncludedRows).toBe(2);
    expect(result.issues).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          code: "DUPLICATE_BADGE_NUMBER",
          severity: "warning",
          badgeNo: "16/2",
        }),
      ])
    );
  });

  it("flags missing deputy head if no active deputy head exists", () => {
    const candidates: CombinedReportSourcePerson[] = [
      {
        ...basePerson,
        id: "p1",
        name: "Member",
        badgeNoOriginal: "১",
        activeMembershipGroupId: "group-1",
        activeMembershipRole: "regular_member",
      },
    ];

    const result = validateCombinedReportReadiness(candidates);

    expect(result.tierCounts.deputyHead).toBe(0);
    expect(result.issues).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          code: "MISSING_DEPUTY_HEAD",
          severity: "warning",
        }),
      ])
    );
  });

  it("accurately computes tier breakdown counts", () => {
    const candidates: CombinedReportSourcePerson[] = [
      {
        ...basePerson,
        id: "deputy",
        name: "Deputy",
        designationCategory: "deputy_head",
      },
      {
        ...basePerson,
        id: "asst-1",
        name: "Asst Deputy 1",
        designationCategory: "assistant_deputy_head",
        designationPositionOrder: 1,
      },
      {
        ...basePerson,
        id: "asst-2",
        name: "Asst Deputy 2",
        designationCategory: "assistant_deputy_head",
        designationPositionOrder: 2,
      },
      {
        ...basePerson,
        id: "leader-1",
        name: "Leader 1",
        activeGroupLeaderOfId: "group-1",
      },
      {
        ...basePerson,
        id: "asst-leader-1",
        name: "Asst Leader 1",
        activeMembershipGroupId: "group-1",
        activeMembershipRole: "assistant_group_leader",
      },
      {
        ...basePerson,
        id: "member-1",
        name: "Member 1",
        activeMembershipGroupId: "group-1",
        activeMembershipRole: "regular_member",
      },
    ];

    const result = validateCombinedReportReadiness(candidates);

    expect(result.totalIncludedRows).toBe(6);
    expect(result.tierCounts).toEqual({
      deputyHead: 1,
      assistantDeputyHead: 2,
      groupLeader: 1,
      groupMember: 2, // 1 asst leader + 1 regular member
    });
  });

  it("flags error if deputy head or assistant deputy head is assigned to a group", () => {
    const candidates: CombinedReportSourcePerson[] = [
      {
        ...basePerson,
        id: "deputy-in-group",
        name: "Deputy In Group",
        badgeNoOriginal: "১",
        designationCategory: "deputy_head",
        designationNameBn: "উপ-প্রধান",
        activeMembershipGroupId: "group-1",
      },
      {
        ...basePerson,
        id: "asst-deputy-leader",
        name: "Asst Deputy Leader",
        badgeNoOriginal: "২",
        designationCategory: "assistant_deputy_head",
        designationNameBn: "সহকারী উপ-প্রধান - ১",
        activeGroupLeaderOfId: "group-2",
      },
    ];

    const result = validateCombinedReportReadiness(candidates);

    expect(result.isReady).toBe(false);
    const errors = result.issues.filter((i) => i.code === "DEPUTY_ASSIGNED_TO_GROUP");
    expect(errors).toHaveLength(2);
    expect(errors[0].severity).toBe("error");
    expect(errors[0].messageBn).toContain("গ্রুপে অন্তর্ভুক্ত রয়েছেন, যা অননুমোদিত");
  });
});
