import { db } from "@/server/db";
import {
  designations,
  groupMemberships,
  groups,
  people,
} from "@/server/db/schema";
import { asc, eq } from "drizzle-orm";
import {
  assertPermission,
  type AuthenticatedActor,
} from "@/server/authorization";
import {
  buildCombinedReportRows,
} from "@/domain/reports/combined-engine";
import {
  validateCombinedReportReadiness,
  type ActiveGroupSummary,
} from "@/domain/reports/readiness-validator";
import type {
  CombinedReportPayload,
  CombinedReportSourcePerson,
} from "@/domain/reports/types";
import { DEFAULT_REPORT_TITLE } from "../schemas/report-export-schema";

export interface CombinedReportQueryOptions {
  reportTitle?: string;
  eventName?: string;
  divisionName?: string;
  reportDate?: string;
  departmentBadgePrefix?: string;
  reportFooter?: string;
  footerOnAllPages?: boolean;
  includeRows?: boolean;
  onlyLeadership?: boolean;
}

/**
 * Service to compile the authoritative Combined Organizational Report dataset
 * from PostgreSQL, validating readiness issues and constructing the 4-tier
 * hierarchy sequence.
 */
export async function getCombinedReportData(
  actor: AuthenticatedActor,
  options?: CombinedReportQueryOptions
): Promise<CombinedReportPayload> {
  // 1. Authorization check
  assertPermission(actor, "reports:view");

  // 2. Fetch all active personnel with joined designations
  const activePersonnel = await db
    .select({
      id: people.id,
      fullName: people.fullName,
      ansarId: people.ansarId,
      codeNo: people.codeNo,
      phone: people.phone,
      badgeNoOriginal: people.badgeNoOriginal,
      fatherName: people.fatherName,
      motherName: people.motherName,
      status: people.status,
      designationId: designations.id,
      designationCode: designations.code,
      designationNameBn: designations.nameBn,
      designationCategory: designations.category,
      designationPositionOrder: designations.positionOrder,
      designationReportPriority: designations.reportPriority,
    })
    .from(people)
    .leftJoin(designations, eq(people.designationId, designations.id))
    .where(eq(people.status, "active"));

  // 3. Fetch active groups and their leaders
  const activeGroups = await db
    .select({
      id: groups.id,
      leaderPersonId: groups.leaderPersonId,
    })
    .from(groups)
    .where(eq(groups.status, "active"))
    .orderBy(asc(groups.sortOrder), asc(groups.createdAt));

  // 4. Fetch active group memberships
  const activeMemberships = await db
    .select({
      id: groupMemberships.id,
      groupId: groupMemberships.groupId,
      personId: groupMemberships.personId,
      membershipRole: groupMemberships.membershipRole,
    })
    .from(groupMemberships)
    .where(eq(groupMemberships.status, "active"));

  // Build lookup maps for group leadership and membership
  const leaderOfMap = new Map<string, string>();
  for (const g of activeGroups) {
    leaderOfMap.set(g.leaderPersonId, g.id);
  }

  const membershipMap = new Map<
    string,
    { groupId: string; role: "assistant_group_leader" | "regular_member" }
  >();
  const groupAssistantMap = new Map<string, boolean>();

  for (const m of activeMemberships) {
    if (!membershipMap.has(m.personId)) {
      membershipMap.set(m.personId, {
        groupId: m.groupId,
        role: m.membershipRole,
      });
    }
    if (m.membershipRole === "assistant_group_leader") {
      groupAssistantMap.set(m.groupId, true);
    }
  }

  // Construct ActiveGroupSummary list for readiness checks
  const groupSummaries: ActiveGroupSummary[] = activeGroups.map((g) => ({
    id: g.id,
    leaderPersonId: g.leaderPersonId,
    hasAssistantLeader: groupAssistantMap.get(g.id) ?? false,
  }));

  // Construct source personnel candidates
  const candidates: CombinedReportSourcePerson[] = activePersonnel.map((p) => {
    const mem = membershipMap.get(p.id);
    return {
      id: p.id,
      name: p.fullName,
      ansarId: p.ansarId,
      codeNo: p.codeNo,
      phone: p.phone,
      badgeNoOriginal: p.badgeNoOriginal,
      fatherName: p.fatherName,
      motherName: p.motherName,
      designationId: p.designationId,
      designationCode: p.designationCode,
      designationNameBn: p.designationNameBn,
      designationCategory: p.designationCategory,
      designationPositionOrder: p.designationPositionOrder,
      designationReportPriority: p.designationReportPriority,
      activeGroupLeaderOfId: leaderOfMap.get(p.id) ?? null,
      activeMembershipGroupId: mem?.groupId ?? null,
      activeMembershipRole: mem?.role ?? null,
      status: p.status,
    };
  });

  // Execute pure domain engines
  const readiness = validateCombinedReportReadiness(candidates, groupSummaries);
  const rows =
    options?.includeRows === false
      ? []
      : buildCombinedReportRows(candidates, {
          onlyLeadership: options?.onlyLeadership,
        });

  const todayStr = new Date().toISOString().split("T")[0];

  return {
    metadata: {
      reportTitle: options?.reportTitle ?? DEFAULT_REPORT_TITLE,
      eventName: options?.eventName ?? "সাধারণ সমাবেশ ও সম্মিলিত দায়িত্ব বণ্টন",
      divisionName: options?.divisionName ?? "ঢাকা বিভাগীয় সদর দপ্তর",
      reportDate: options?.reportDate ?? todayStr,
      departmentBadgePrefix: options?.departmentBadgePrefix,
      reportFooter: options?.reportFooter,
      footerOnAllPages: options?.footerOnAllPages,
      generatedAt: new Date().toISOString(),
    },
    readiness,
    rows,
    personnelBadges: activePersonnel.map((p) => ({
      badgeNoOriginal: p.badgeNoOriginal,
    })),
  };
}

/**
 * Service to compile the Leadership Report dataset containing ONLY:
 * Tier 1: Deputy Head(s)
 * Tier 2: Assistant Deputy Heads
 * Tier 3: Group Leaders
 * (General group members are omitted).
 */
export async function getLeadershipReportData(
  actor: AuthenticatedActor,
  options?: Omit<CombinedReportQueryOptions, "onlyLeadership">
): Promise<CombinedReportPayload> {
  return getCombinedReportData(actor, {
    ...options,
    onlyLeadership: true,
  });
}
