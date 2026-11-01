import { describe, it, expect } from "vitest";
import { groupReadinessIssues } from "@/features/reports/lib/issue-fix-links";
import type { ReadinessIssue, GroupReadinessIssue } from "@/domain/reports/types";

describe("issue-fix-links helper", () => {
  it("returns empty array when there are no issues", () => {
    const result = groupReadinessIssues([], []);
    expect(result).toEqual([]);
  });

  it("groups unassigned active personnel with correct count, Bengali summary, and filter URL", () => {
    const issues: ReadinessIssue[] = [
      {
        code: "UNASSIGNED_ACTIVE_PERSONNEL",
        severity: "warning",
        messageBn: "টেস্ট",
        messageEn: "Test",
        personId: "p1",
      },
      {
        code: "UNASSIGNED_ACTIVE_PERSONNEL",
        severity: "warning",
        messageBn: "টেস্ট",
        messageEn: "Test",
        personId: "p2",
      },
    ];

    const result = groupReadinessIssues(issues, []);
    expect(result).toHaveLength(1);
    expect(result[0]).toEqual({
      code: "UNASSIGNED_ACTIVE_PERSONNEL",
      count: 2,
      summaryBn: "২ জন কোনো গ্রুপে নেই",
      href: "/people?filter=unassigned",
      actionTextBn: "গ্রুপে দিন →",
      severity: "warning",
    });
  });

  it("links directly to group detail when only one group is missing assistant leader", () => {
    const groupIssues: GroupReadinessIssue[] = [
      {
        code: "GROUP_MISSING_ASSISTANT_LEADER",
        severity: "warning",
        messageBn: "সহকারী নেই",
        messageEn: "No assistant",
      },
    ];

    const result = groupReadinessIssues([], [
      { groupId: "group-uuid-1", issues: groupIssues },
    ]);

    expect(result).toHaveLength(1);
    expect(result[0]).toEqual({
      code: "GROUP_MISSING_ASSISTANT_LEADER",
      count: 1,
      summaryBn: "১টি গ্রুপে সহকারী নেই",
      href: "/groups/group-uuid-1",
      actionTextBn: "ঠিক করুন →",
      severity: "warning",
    });
  });

  it("links to filtered groups list when multiple groups are missing assistant leader", () => {
    const group1Issues: GroupReadinessIssue[] = [
      {
        code: "GROUP_MISSING_ASSISTANT_LEADER",
        severity: "warning",
        messageBn: "সহকারী নেই",
        messageEn: "No assistant",
      },
    ];
    const group2Issues: GroupReadinessIssue[] = [
      {
        code: "GROUP_MISSING_ASSISTANT_LEADER",
        severity: "warning",
        messageBn: "সহকারী নেই",
        messageEn: "No assistant",
      },
    ];

    const result = groupReadinessIssues([], [
      { groupId: "group-1", issues: group1Issues },
      { groupId: "group-2", issues: group2Issues },
    ]);

    expect(result).toHaveLength(1);
    expect(result[0]).toEqual({
      code: "GROUP_MISSING_ASSISTANT_LEADER",
      count: 2,
      summaryBn: "২টি গ্রুপে সহকারী নেই",
      href: "/groups?filter=needs-assistant",
      actionTextBn: "ঠিক করুন →",
      severity: "warning",
    });
  });

  it("aggregates missing badges, duplicate badges, and deputy head correctly", () => {
    const combinedIssues: ReadinessIssue[] = [
      {
        code: "MISSING_BADGE_NUMBER",
        severity: "warning",
        messageBn: "ব্যাজ নেই",
        messageEn: "Missing badge",
      },
      {
        code: "MISSING_BADGE_NUMBER",
        severity: "warning",
        messageBn: "ব্যাজ নেই",
        messageEn: "Missing badge",
      },
      {
        code: "MISSING_BADGE_NUMBER",
        severity: "warning",
        messageBn: "ব্যাজ নেই",
        messageEn: "Missing badge",
      },
      {
        code: "DUPLICATE_BADGE_NUMBER",
        severity: "warning",
        messageBn: "একই ব্যাজ",
        messageEn: "Duplicate badge",
      },
      {
        code: "MISSING_DEPUTY_HEAD",
        severity: "warning",
        messageBn: "উপ-প্রধান নেই",
        messageEn: "Missing deputy head",
      },
    ];

    const result = groupReadinessIssues(combinedIssues, []);
    expect(result).toHaveLength(3);

    const missingDeputy = result.find((r) => r.code === "MISSING_DEPUTY_HEAD");
    expect(missingDeputy?.summaryBn).toBe("উপ-প্রধান নির্ধারিত হয়নি");
    expect(missingDeputy?.href).toBe("/people");

    const missingBadge = result.find((r) => r.code === "MISSING_BADGE_NUMBER");
    expect(missingBadge?.summaryBn).toBe("৩ জনের ব্যাজ নম্বর নেই");
    expect(missingBadge?.href).toBe("/people?filter=no-badge");

    const dupBadge = result.find((r) => r.code === "DUPLICATE_BADGE_NUMBER");
    expect(dupBadge?.summaryBn).toBe("১টি ব্যাজ নম্বর একাধিকবার আছে");
    expect(dupBadge?.href).toBe("/people?filter=duplicate-badge");
  });
});
