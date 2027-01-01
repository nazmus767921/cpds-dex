import { enToBnDigits } from "@/domain/reports/badge-type-mapper";
import type {
  GroupReadinessIssue,
  ReadinessIssue,
} from "@/domain/reports/types";

export interface GroupedIssueItem {
  code: string;
  count: number;
  summaryBn: string;
  href: string;
  actionTextBn: string;
  severity: "error" | "warning";
}

export interface GroupIssuesContext {
  groupId: string;
  groupName?: string;
  issues: GroupReadinessIssue[];
}

/**
 * Maps readiness and group issues into actionable, grouped items with Bengali
 * summaries and direct filter/action URLs according to the UX specification.
 */
export function groupReadinessIssues(
  combinedIssues: ReadinessIssue[] = [],
  groupIssuesList: GroupIssuesContext[] = []
): GroupedIssueItem[] {
  const countsByCode = new Map<string, number>();
  const firstGroupIdByCode = new Map<string, string>();

  // Process combined report issues
  for (const issue of combinedIssues) {
    countsByCode.set(issue.code, (countsByCode.get(issue.code) ?? 0) + 1);
    if (issue.groupId && !firstGroupIdByCode.has(issue.code)) {
      firstGroupIdByCode.set(issue.code, issue.groupId);
    }
  }

  // Process group-specific issues
  for (const group of groupIssuesList) {
    for (const issue of group.issues) {
      countsByCode.set(issue.code, (countsByCode.get(issue.code) ?? 0) + 1);
      if (!firstGroupIdByCode.has(issue.code)) {
        firstGroupIdByCode.set(issue.code, group.groupId);
      }
    }
  }

  const result: GroupedIssueItem[] = [];

  // 0. Deputy assigned to group (critical error)
  const deputyInGroupCount = countsByCode.get("DEPUTY_ASSIGNED_TO_GROUP") ?? 0;
  if (deputyInGroupCount > 0) {
    result.push({
      code: "DEPUTY_ASSIGNED_TO_GROUP",
      count: deputyInGroupCount,
      summaryBn:
        deputyInGroupCount === 1
          ? "১ জন উপ-প্রধান গ্রুপে অন্তর্ভুক্ত আছেন"
          : `${enToBnDigits(deputyInGroupCount)} জন উপ-প্রধান গ্রুপে অন্তর্ভুক্ত আছেন`,
      href: "/issues?category=DEPUTY_ASSIGNED_TO_GROUP",
      actionTextBn: "ঠিক করুন →",
      severity: "error",
    });
  }

  // 1. Unassigned personnel
  const unassignedCount = countsByCode.get("UNASSIGNED_ACTIVE_PERSONNEL") ?? 0;
  if (unassignedCount > 0) {
    result.push({
      code: "UNASSIGNED_ACTIVE_PERSONNEL",
      count: unassignedCount,
      summaryBn: `${enToBnDigits(unassignedCount)} জন কোনো গ্রুপে নেই`,
      href: "/people?filter=unassigned",
      actionTextBn: "গ্রুপে দিন →",
      severity: "warning",
    });
  }

  // 2. Missing deputy head
  const missingDeputyCount = countsByCode.get("MISSING_DEPUTY_HEAD") ?? 0;
  if (missingDeputyCount > 0) {
    result.push({
      code: "MISSING_DEPUTY_HEAD",
      count: missingDeputyCount,
      summaryBn: "উপ-প্রধান নির্ধারিত হয়নি",
      href: "/people",
      actionTextBn: "পদবি দিন →",
      severity: "warning",
    });
  }

  // 3. Groups missing assistant leader
  const missingAssistantCount =
    countsByCode.get("GROUP_MISSING_ASSISTANT_LEADER") ?? 0;
  if (missingAssistantCount > 0) {
    const singleGroupId =
      missingAssistantCount === 1
        ? firstGroupIdByCode.get("GROUP_MISSING_ASSISTANT_LEADER")
        : undefined;

    result.push({
      code: "GROUP_MISSING_ASSISTANT_LEADER",
      count: missingAssistantCount,
      summaryBn:
        missingAssistantCount === 1
          ? "১টি গ্রুপে সহকারী নেই"
          : `${enToBnDigits(missingAssistantCount)}টি গ্রুপে সহকারী নেই`,
      href: singleGroupId
        ? `/groups/${singleGroupId}`
        : "/groups?filter=needs-assistant",
      actionTextBn: "ঠিক করুন →",
      severity: "warning",
    });
  }

  // 4. Missing badge numbers
  const missingBadgeCount = countsByCode.get("MISSING_BADGE_NUMBER") ?? 0;
  if (missingBadgeCount > 0) {
    result.push({
      code: "MISSING_BADGE_NUMBER",
      count: missingBadgeCount,
      summaryBn: `${enToBnDigits(missingBadgeCount)} জনের ব্যাজ নম্বর নেই`,
      href: "/people?filter=no-badge",
      actionTextBn: "ঠিক করুন →",
      severity: "warning",
    });
  }

  // 5. Duplicate badge numbers
  const duplicateBadgeCount = countsByCode.get("DUPLICATE_BADGE_NUMBER") ?? 0;
  if (duplicateBadgeCount > 0) {
    result.push({
      code: "DUPLICATE_BADGE_NUMBER",
      count: duplicateBadgeCount,
      summaryBn: `${enToBnDigits(duplicateBadgeCount)}টি ব্যাজ নম্বর একাধিকবার আছে`,
      href: "/people?filter=duplicate-badge",
      actionTextBn: "ঠিক করুন →",
      severity: "warning",
    });
  }

  // 6. Group has no members
  const emptyGroupCount = countsByCode.get("GROUP_NO_MEMBERS") ?? 0;
  if (emptyGroupCount > 0) {
    const singleGroupId =
      emptyGroupCount === 1
        ? firstGroupIdByCode.get("GROUP_NO_MEMBERS")
        : undefined;

    result.push({
      code: "GROUP_NO_MEMBERS",
      count: emptyGroupCount,
      summaryBn:
        emptyGroupCount === 1
          ? "১টি গ্রুপে কোনো সদস্য নেই"
          : `${enToBnDigits(emptyGroupCount)}টি গ্রুপে কোনো সদস্য নেই`,
      href: singleGroupId ? `/groups/${singleGroupId}` : "/groups?filter=empty",
      actionTextBn: "সদস্য দিন →",
      severity: "warning",
    });
  }

  // 7. Group missing leader or inactive leader
  const missingLeaderCount =
    (countsByCode.get("GROUP_MISSING_LEADER") ?? 0) +
    (countsByCode.get("INACTIVE_GROUP_LEADER") ?? 0);
  if (missingLeaderCount > 0) {
    const singleGroupId =
      missingLeaderCount === 1
        ? firstGroupIdByCode.get("GROUP_MISSING_LEADER") ||
          firstGroupIdByCode.get("INACTIVE_GROUP_LEADER")
        : undefined;

    result.push({
      code: "GROUP_MISSING_LEADER",
      count: missingLeaderCount,
      summaryBn:
        missingLeaderCount === 1
          ? "গ্রুপের লিডার নেই বা নিষ্ক্রিয়"
          : `${enToBnDigits(missingLeaderCount)}টি গ্রুপের লিডার নেই বা নিষ্ক্রিয়`,
      href: singleGroupId ? `/groups/${singleGroupId}` : "/groups",
      actionTextBn: "ঠিক করুন →",
      severity: "error",
    });
  }

  return result;
}
