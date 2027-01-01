import type { BadgeAuditResult } from "@/domain/people/badge-audit-service";

export type IssueSeverity = "error" | "warning" | "info";

export type IssueRouteScope = "dashboard" | "people" | "groups" | "reports";

export type IssueCategoryCode =
  | "DEPUTY_ASSIGNED_TO_GROUP"
  | "GROUP_MISSING_LEADER"
  | "MISSING_DEPUTY_HEAD"
  | "DUPLICATE_BADGE_NUMBER"
  | "UNASSIGNED_ACTIVE_PERSONNEL"
  | "MISSING_BADGE_NUMBER"
  | "GROUP_MISSING_ASSISTANT_LEADER"
  | "GROUP_NO_MEMBERS"
  | "MISSING_PHONE"
  | "MISSING_ANSAR_ID"
  | "MISSING_FATHER_NAME"
  | "MISSING_MOTHER_NAME"
  | "BADGE_SEQUENCE_GAPS";

export interface IssuePersonItem {
  id: string;
  fullName: string;
  ansarId: string | null;
  badgeNoOriginal: string | null;
  phone: string | null;
  designationId: string | null;
  designationNameBn: string | null;
  designationCategory: string | null;
  groupId: string | null;
  groupName: string | null;
  membershipRole: "assistant_group_leader" | "regular_member" | null;
  isLeaderOfGroupId: string | null;
  isLeaderOfGroupName: string | null;
}

export interface IssueGroupMemberOption {
  personId: string;
  fullName: string;
  badgeNoOriginal: string | null;
  phone: string | null;
  membershipRole: "assistant_group_leader" | "regular_member";
}

export interface IssueGroupItem {
  id: string;
  name: string;
  leaderPersonId: string | null;
  leaderName: string | null;
  leaderBadgeNo: string | null;
  leaderStatus: "active" | "archived" | null;
  assistantLeaderName: string | null;
  memberCount: number;
  missingBadgeCount: number;
  members: IssueGroupMemberOption[];
}

export interface DuplicateBadgeGroup {
  normalizedBadge: string;
  displayBadge: string;
  people: IssuePersonItem[];
}

export interface IssueCategoryMeta {
  code: IssueCategoryCode;
  severity: IssueSeverity;
  titleBn: string;
  titleEn: string;
  descBn: string;
  descEn: string;
  count: number;
  routeScope: IssueRouteScope[];
}

export interface ActiveGroupChoice {
  id: string;
  name: string;
  leaderName: string | null;
  leaderBadgeNo: string | null;
  memberCount: number;
  hasAssistant: boolean;
}

export interface EligibleCandidateOption {
  id: string;
  fullName: string;
  badgeNoOriginal: string | null;
  phone: string | null;
  designationNameBn: string | null;
  designationCategory: string | null;
}

export interface IssuesSummaryCounts {
  errorCount: number;
  warningCount: number;
  /** Errors + Warnings (report-readiness urgent issues; excludes info/hygiene) */
  urgentCount: number;
  infoCount: number;
  totalCount: number;
  isReportReady: boolean;
  categories: Array<{
    code: IssueCategoryCode;
    severity: IssueSeverity;
    count: number;
    titleBn: string;
    titleEn: string;
    routeScope: IssueRouteScope[];
  }>;
}

export interface IssuesWorkbenchPayload {
  summary: {
    errorCount: number;
    warningCount: number;
    urgentCount: number;
    infoCount: number;
    totalCount: number;
    isReportReady: boolean;
    departmentBadgePrefix: string;
    nextSuggestedBadges: string[];
  };
  categories: IssueCategoryMeta[];
  items: {
    deputyInGroup: IssuePersonItem[];
    groupsMissingLeader: IssueGroupItem[];
    missingDeputyHead: boolean;
    duplicateBadges: DuplicateBadgeGroup[];
    unassignedPeople: IssuePersonItem[];
    missingBadgePeople: IssuePersonItem[];
    groupsMissingAssistant: IssueGroupItem[];
    emptyGroups: IssueGroupItem[];
    missingPhonePeople: IssuePersonItem[];
    missingAnsarIdPeople: IssuePersonItem[];
    missingFatherNamePeople: IssuePersonItem[];
    missingMotherNamePeople: IssuePersonItem[];
    badgeGaps: BadgeAuditResult;
  };
  options: {
    activeGroups: ActiveGroupChoice[];
    deputyHeadDesignationId: string | null;
    eligibleDeputyCandidates: EligibleCandidateOption[];
    eligibleLeaderCandidates: EligibleCandidateOption[];
  };
  permissions: {
    canUpdatePeople: boolean;
    canAssignGroup: boolean;
    canUpdateGroup: boolean;
    canCreatePeople: boolean;
  };
}

export const ISSUE_CATEGORY_ORDER: readonly IssueCategoryCode[] = [
  // Errors
  "DEPUTY_ASSIGNED_TO_GROUP",
  "GROUP_MISSING_LEADER",
  // Warnings
  "MISSING_DEPUTY_HEAD",
  "DUPLICATE_BADGE_NUMBER",
  "UNASSIGNED_ACTIVE_PERSONNEL",
  "MISSING_BADGE_NUMBER",
  "GROUP_MISSING_ASSISTANT_LEADER",
  "GROUP_NO_MEMBERS",
  // Info / Data Hygiene
  "MISSING_PHONE",
  "MISSING_ANSAR_ID",
  "MISSING_FATHER_NAME",
  "MISSING_MOTHER_NAME",
  "BADGE_SEQUENCE_GAPS",
] as const;

export function isValidIssueCategoryCode(
  value: string | null | undefined
): value is IssueCategoryCode {
  if (!value) return false;
  return (ISSUE_CATEGORY_ORDER as readonly string[]).includes(value);
}
