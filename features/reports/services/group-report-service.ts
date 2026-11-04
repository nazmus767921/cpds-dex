import { db } from "@/server/db";
import {
  groupMemberships,
  groups,
  people,
} from "@/server/db/schema";
import { and, asc, eq, inArray } from "drizzle-orm";
import {
  assertPermission,
  type AuthenticatedActor,
} from "@/server/authorization";
import {
  buildAllGroupsReportPayload,
  buildGroupReportPayload,
} from "@/domain/reports/group-engine";
import type {
  AllGroupsReportPayload,
  GroupReportMember,
  GroupReportPayload,
  RawGroupReportData,
  ReportMetadata,
} from "@/domain/reports/types";
import { DEFAULT_REPORT_TITLE } from "@/features/reports/schemas/report-export-schema";

const defaultMetadata: ReportMetadata = {
  reportTitle: DEFAULT_REPORT_TITLE,
  eventName: "জলসায়ে ওরস পাক-এ-শাহ চন্দ্রপুরী - ২০২৬",
  divisionName: "খানায়ে তাবারক পরিবেশন মাঠ",
  locationName: "চন্দ্রপাড়া, সদরপুর, ফরিদপুর",
  reportDate: "০১/১১/২০২৬",
};

/**
 * Service to fetch and construct the official report payload for a single group.
 */
export async function getGroupReportData(
  groupId: string,
  actor: AuthenticatedActor,
  metadata?: Partial<ReportMetadata>
): Promise<GroupReportPayload> {
  assertPermission(actor, "reports:view");

  // 1. Fetch group with joined leader
  const [groupRecord] = await db
    .select({
      id: groups.id,
      exportSlugOverride: groups.exportSlugOverride,
      status: groups.status,
      leaderPersonId: groups.leaderPersonId,
      leaderName: people.fullName,
      leaderBadgeNo: people.badgeNoOriginal,
      leaderPhone: people.phone,
      leaderAnsarId: people.ansarId,
    })
    .from(groups)
    .leftJoin(people, eq(groups.leaderPersonId, people.id))
    .where(eq(groups.id, groupId))
    .limit(1);

  if (!groupRecord) {
    throw new Error(`Group with ID ${groupId} not found.`);
  }

  // 2. Fetch active members with joined person master records
  const memberRecords = await db
    .select({
      id: groupMemberships.id,
      personId: groupMemberships.personId,
      membershipRole: groupMemberships.membershipRole,
      sortOrder: groupMemberships.sortOrder,
      name: people.fullName,
      badgeNo: people.badgeNoOriginal,
      ansarId: people.ansarId,
      codeNo: people.codeNo,
      phone: people.phone,
      fatherName: people.fatherName,
      motherName: people.motherName,
    })
    .from(groupMemberships)
    .innerJoin(people, eq(groupMemberships.personId, people.id))
    .where(
      and(
        eq(groupMemberships.groupId, groupId),
        eq(groupMemberships.status, "active")
      )
    )
    .orderBy(asc(groupMemberships.sortOrder));

  const rawGroupData: RawGroupReportData = {
    id: groupRecord.id,
    name: groupRecord.leaderName
      ? `গ্রুপ: ${groupRecord.leaderName}`
      : "গ্রুপ",
    exportSlugOverride: groupRecord.exportSlugOverride,
    leader: groupRecord.leaderPersonId
      ? {
          id: groupRecord.leaderPersonId,
          name: groupRecord.leaderName || "Unknown Leader",
          badgeNo: groupRecord.leaderBadgeNo,
          phone: groupRecord.leaderPhone,
          ansarId: groupRecord.leaderAnsarId,
        }
      : null,
    members: memberRecords.map(
      (m): GroupReportMember => ({
        id: m.id,
        membershipId: m.id,
        personId: m.personId,
        name: m.name,
        badgeNo: m.badgeNo,
        ansarId: m.ansarId,
        codeNo: m.codeNo,
        phone: m.phone,
        fatherName: m.fatherName,
        motherName: m.motherName,
        membershipRole: m.membershipRole,
        sortOrder: m.sortOrder,
      })
    ),
  };

  const payload = buildGroupReportPayload(rawGroupData);
  payload.metadata = {
    ...defaultMetadata,
    ...metadata,
    generatedAt: new Date().toISOString(),
  };

  return payload;
}

/**
 * Service to fetch all active groups and compile the consolidated report payload.
 */
export async function getAllGroupsReportData(
  actor: AuthenticatedActor,
  metadata?: Partial<ReportMetadata>
): Promise<AllGroupsReportPayload> {
  assertPermission(actor, "reports:view");

  // 1. Fetch all active groups with joined leaders
  const activeGroups = await db
    .select({
      id: groups.id,
      exportSlugOverride: groups.exportSlugOverride,
      leaderPersonId: groups.leaderPersonId,
      leaderName: people.fullName,
      leaderBadgeNo: people.badgeNoOriginal,
      leaderPhone: people.phone,
      leaderAnsarId: people.ansarId,
    })
    .from(groups)
    .leftJoin(people, eq(groups.leaderPersonId, people.id))
    .where(eq(groups.status, "active"))
    .orderBy(asc(groups.sortOrder), asc(groups.createdAt));

  if (activeGroups.length === 0) {
    return {
      groups: [],
      totalGroups: 0,
      totalMembers: 0,
      metadata: {
        ...defaultMetadata,
        ...metadata,
        generatedAt: new Date().toISOString(),
      },
    };
  }

  const groupIds = activeGroups.map((g) => g.id);

  // 2. Fetch all active memberships for these groups
  const memberRecords = await db
    .select({
      groupId: groupMemberships.groupId,
      personId: groupMemberships.personId,
      membershipRole: groupMemberships.membershipRole,
      sortOrder: groupMemberships.sortOrder,
      name: people.fullName,
      badgeNo: people.badgeNoOriginal,
      ansarId: people.ansarId,
      codeNo: people.codeNo,
      phone: people.phone,
      fatherName: people.fatherName,
      motherName: people.motherName,
    })
    .from(groupMemberships)
    .innerJoin(people, eq(groupMemberships.personId, people.id))
    .where(
      and(
        inArray(groupMemberships.groupId, groupIds),
        eq(groupMemberships.status, "active")
      )
    )
    .orderBy(asc(groupMemberships.sortOrder));

  // Group members by groupId
  const membersByGroup = new Map<string, GroupReportMember[]>();
  for (const m of memberRecords) {
    const list = membersByGroup.get(m.groupId) || [];
    list.push({
      id: m.personId,
      personId: m.personId,
      name: m.name,
      badgeNo: m.badgeNo,
      ansarId: m.ansarId,
      codeNo: m.codeNo,
      phone: m.phone,
      fatherName: m.fatherName,
      motherName: m.motherName,
      membershipRole: m.membershipRole,
      sortOrder: m.sortOrder,
    });
    membersByGroup.set(m.groupId, list);
  }

  // Construct raw groups
  const rawGroups: RawGroupReportData[] = activeGroups.map((g) => ({
    id: g.id,
    name: g.leaderName ? `গ্রুপ: ${g.leaderName}` : "গ্রুপ",
    exportSlugOverride: g.exportSlugOverride,
    leader: g.leaderPersonId
      ? {
          id: g.leaderPersonId,
          name: g.leaderName || "Unknown Leader",
          badgeNo: g.leaderBadgeNo,
          phone: g.leaderPhone,
          ansarId: g.leaderAnsarId,
        }
      : null,
    members: membersByGroup.get(g.id) || [],
  }));

  const payload = buildAllGroupsReportPayload(rawGroups);
  payload.metadata = {
    ...defaultMetadata,
    ...metadata,
    generatedAt: new Date().toISOString(),
  };

  return payload;
}
