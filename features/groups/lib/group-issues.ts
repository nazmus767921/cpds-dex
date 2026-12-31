import { enToBnDigits } from "@/domain/reports/badge-type-mapper";
import type { GroupListItem } from "../services/group-service";

export type GroupIssueCode =
  | "missing-assistant"
  | "empty-group"
  | "missing-badges";

export interface GroupIssueItem {
  code: GroupIssueCode;
  labelBn: string;
  labelEn: string;
}

export interface GroupIssueSummary {
  hasIssues: boolean;
  issues: GroupIssueItem[];
  count: number;
  tooltipBn: string;
  tooltipEn: string;
}

/**
 * Derives report-readiness issues for a group list item using data already
 * returned by listGroups() — zero extra DB queries.
 */
export function getGroupIssues(group: Pick<
  GroupListItem,
  "assistantLeader" | "memberCount" | "missingBadgeCount"
>): GroupIssueSummary {
  const issues: GroupIssueItem[] = [];

  if (!group.assistantLeader) {
    issues.push({
      code: "missing-assistant",
      labelBn: "সহকারী লিডার নেই",
      labelEn: "No assistant leader",
    });
  }

  if (group.memberCount === 0) {
    issues.push({
      code: "empty-group",
      labelBn: "কোনো সদস্য নেই",
      labelEn: "No members",
    });
  }

  if (group.missingBadgeCount > 0) {
    issues.push({
      code: "missing-badges",
      labelBn: `${enToBnDigits(group.missingBadgeCount)}টি ব্যাজ নম্বর বাকি`,
      labelEn: `${group.missingBadgeCount} missing badge${group.missingBadgeCount === 1 ? "" : "s"}`,
    });
  }

  return {
    hasIssues: issues.length > 0,
    issues,
    count: issues.length,
    tooltipBn: issues.map((i) => i.labelBn).join(" • "),
    tooltipEn: issues.map((i) => i.labelEn).join(" • "),
  };
}
