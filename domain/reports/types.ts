export type BadgeTypeColor = "সবুজ" | "হলুদ" | "কমলা" | "লাল";

export type CombinedReportTier =
  | "deputy_head"
  | "assistant_deputy_head"
  | "group_leader"
  | "group_member";

export interface CombinedReportSourcePerson {
  id: string;
  name: string;
  ansarId: string | null;
  codeNo: string | null;
  phone: string | null;
  badgeNoOriginal: string | null;
  fatherName: string | null;
  motherName: string | null;
  designationId: string | null;
  designationCode: string | null;
  designationNameBn: string | null;
  designationCategory: string | null;
  designationPositionOrder: number | null;
  designationReportPriority: number | null;
  // Group relationships
  activeGroupLeaderOfId: string | null; // Group ID if person is an active leader
  activeMembershipGroupId: string | null; // Group ID if person is an active member
  activeMembershipRole: "assistant_group_leader" | "regular_member" | null;
  status: "active" | "archived";
}

export interface CombinedReportRow {
  serialNo: number;
  serialNoBn: string;
  badgeNoOriginal: string | null;
  badgeTypeLabel: BadgeTypeColor;
  tier: CombinedReportTier;
  personId: string;
  name: string;
  ansarId: string | null;
  codeNo: string | null;
  phone: string | null;
  fatherName: string | null;
  motherName: string | null;
  designationNameBn: string | null;
  signature: string | null;
  reportDate: string | null;
  remarks: string | null;
}

export type ReadinessIssueCode =
  | "MISSING_BADGE_NUMBER"
  | "DUPLICATE_BADGE_NUMBER"
  | "UNASSIGNED_ACTIVE_PERSONNEL"
  | "MISSING_DEPUTY_HEAD"
  | "GROUP_MISSING_ASSISTANT_LEADER"
  | "INACTIVE_GROUP_LEADER"
  | "DEPUTY_ASSIGNED_TO_GROUP";

export interface ReadinessIssue {
  code: ReadinessIssueCode;
  severity: "error" | "warning";
  messageBn: string;
  messageEn: string;
  personId?: string;
  personName?: string;
  badgeNo?: string;
  groupId?: string;
}

export interface CombinedReportReadiness {
  isReady: boolean;
  canExport: boolean;
  totalActivePersonnel: number;
  totalIncludedRows: number;
  totalUnassignedPersonnel: number;
  tierCounts: {
    deputyHead: number;
    assistantDeputyHead: number;
    groupLeader: number;
    groupMember: number;
  };
  issues: ReadinessIssue[];
}

export interface CombinedReportPayload {
  metadata: {
    reportTitle?: string;
    eventName: string;
    divisionName: string;
    locationName: string;
    reportDate: string;
    generatedAt: string;
  };
  readiness: CombinedReportReadiness;
  rows: CombinedReportRow[];
}

export interface ReportMetadata {
  reportTitle?: string;
  eventName: string;
  divisionName: string;
  locationName: string;
  reportDate: string;
  generatedAt?: string;
}

// ----------------------------------------------------
// Group Report Specific Contracts (Phase 7)
// ----------------------------------------------------

export interface GroupReportMember {
  id: string;
  personId: string;
  name: string;
  ansarId: string | null;
  codeNo: string | null;
  phone: string | null;
  badgeNo: string | null;
  fatherName: string | null;
  motherName: string | null;
  membershipRole: "assistant_group_leader" | "regular_member" | string;
  sortOrder?: number | null;
  [key: string]: unknown;
}

export interface GroupReportRow {
  id?: string;
  membershipId?: string;
  serialNo: number;
  serialNoBn: string;
  personId: string;
  name: string;
  badgeNo: string | null;
  badgeTypeLabel: "লাল";
  ansarId: string | null;
  codeNo: string | null;
  phone: string | null;
  fatherName: string | null;
  motherName: string | null;
  membershipRole: "assistant_group_leader" | "regular_member" | string;
  signature: string | null;
  reportDate: string | null;
  remarks: string | null;
}

export interface RawGroupReportData {
  id: string;
  name: string;
  leader: {
    id: string;
    name: string;
    badgeNo: string | null;
    phone?: string | null;
    ansarId?: string | null;
  } | null;
  exportSlugOverride?: string | null;
  members: GroupReportMember[];
}

export interface GroupReadinessIssue {
  code:
    | "GROUP_MISSING_LEADER"
    | "GROUP_MISSING_ASSISTANT_LEADER"
    | "GROUP_NO_MEMBERS"
    | "MISSING_BADGE_NUMBER";
  severity: "error" | "warning";
  messageBn: string;
  messageEn: string;
  personId?: string;
  personName?: string;
}

export interface GroupReportPayload {
  groupId: string;
  groupName: string;
  exportSlug: string;
  leader: {
    id: string;
    name: string;
    badgeNo: string | null;
  } | null;
  assistantLeader: {
    id: string;
    name: string;
    badgeNo: string | null;
  } | null;
  rows: GroupReportRow[];
  totalMembers: number;
  issues: GroupReadinessIssue[];
  metadata?: ReportMetadata;
}

export interface AllGroupsReportPayload {
  groups: GroupReportPayload[];
  totalGroups: number;
  totalMembers: number;
  metadata?: ReportMetadata;
}
