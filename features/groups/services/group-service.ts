import { cache } from "react";
import { db } from "@/server/db";
import { groups, groupMemberships, people, designations } from "@/server/db/schema";
import {
  and,
  asc,
  count,
  desc,
  eq,
  ilike,
  inArray,
  max,
  ne,
  notInArray,
  or,
  sql,
} from "drizzle-orm";
import {
  assertPermission,
  type AuthenticatedActor,
} from "@/server/authorization";
import { recordAuditEvent } from "@/features/audit/services/audit-service";
import {
  computeGroupExportSlug,
  sortRosterMembers,
  validateMembershipEligibility,
  type RosterMemberItem,
} from "@/domain/groups/roster-engine";
import { bnToEnDigits } from "@/domain/people/badge-sorter";
import { enToBnDigits } from "@/domain/reports/badge-type-mapper";
import { LOCAL_OWNER } from "@/server/db/bootstrap";
import type {
  GroupMembershipRole,
  RecordStatus,
} from "@/server/db/schema";

export interface GroupLeaderSummary {
  id: string;
  fullName: string;
  ansarId: string | null;
  phone: string | null;
  badgeNoOriginal: string | null;
  badgeSortKey: string | null;
  designationName?: string | null;
}

export interface AssistantLeaderSummary {
  id: string;
  personId: string;
  fullName: string;
  ansarId: string | null;
  phone: string | null;
  badgeNoOriginal: string | null;
}

export interface GroupListItem {
  id: string;
  leaderPersonId: string;
  exportSlugOverride: string | null;
  sortOrder: number;
  status: RecordStatus;
  createdAt: Date;
  updatedAt: Date;
  leader: GroupLeaderSummary;
  assistantLeader: AssistantLeaderSummary | null;
  memberCount: number;
  missingBadgeCount: number;
  computedExportSlug: string;
}

export interface GroupRosterMember extends RosterMemberItem {
  ansarId: string | null;
  codeNo: string | null;
  phone: string | null;
  fatherName: string | null;
  motherName: string | null;
  designationName: string | null;
  joinedAt: Date;
}

export interface GroupDetailWithRoster {
  id: string;
  leaderPersonId: string;
  exportSlugOverride: string | null;
  status: RecordStatus;
  createdAt: Date;
  updatedAt: Date;
  leader: GroupLeaderSummary;
  assistantLeader: AssistantLeaderSummary | null;
  computedExportSlug: string;
  rosterMembers: GroupRosterMember[];
}

export class GroupDomainError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "GroupDomainError";
  }
}

export type DbOrTx = typeof db | Parameters<Parameters<typeof db.transaction>[0]>[0];

/**
 * Reconciles and ensures that every active person with the "group_leader" designation
 * has an active group record, ordered naturally by badge number.
 */
export async function reconcileGroupLeaderGroups(
  actor?: AuthenticatedActor,
  externalTx?: DbOrTx
): Promise<{ createdCount: number; groupIds: string[] }> {
  const runner = async (tx: DbOrTx) => {
    // Fast path: does any active person with 'group_leader' designation lack an active group?
    const [unassignedLeaderExists] = await tx
      .select({ id: people.id })
      .from(people)
      .innerJoin(designations, eq(people.designationId, designations.id))
      .where(
        and(
          eq(people.status, "active"),
          eq(designations.category, "group_leader"),
          sql`NOT EXISTS (
            SELECT 1 FROM groups g WHERE g.leader_person_id = ${people.id} AND g.status = 'active'
          )`
        )
      )
      .limit(1);

    if (!unassignedLeaderExists) {
      return { createdCount: 0, groupIds: [] };
    }

    // 1. Fetch all active people with designation category 'group_leader'
    const leaderCandidates = await tx
      .select({
        id: people.id,
        fullName: people.fullName,
        badgeNoOriginal: people.badgeNoOriginal,
        badgeSortKey: people.badgeSortKey,
      })
      .from(people)
      .innerJoin(designations, eq(people.designationId, designations.id))
      .where(
        and(
          eq(people.status, "active"),
          eq(designations.category, "group_leader")
        )
      );

    if (leaderCandidates.length === 0) {
      return { createdCount: 0, groupIds: [] };
    }

    // 2. Fetch all active groups to see who already leads a group
    const activeGroups = await tx
      .select({
        id: groups.id,
        leaderPersonId: groups.leaderPersonId,
        sortOrder: groups.sortOrder,
      })
      .from(groups)
      .where(eq(groups.status, "active"));

    const assignedLeaderIds = new Set(activeGroups.map((g) => g.leaderPersonId));

    // 3. Filter to leaders who do not have an active group
    const unassignedLeaders = leaderCandidates.filter(
      (l) => !assignedLeaderIds.has(l.id)
    );

    if (unassignedLeaders.length === 0) {
      return { createdCount: 0, groupIds: [] };
    }

    // 4. Sort unassigned leaders by badgeSortKey (natural badge ordering)
    unassignedLeaders.sort((a, b) => {
      if (a.badgeSortKey && b.badgeSortKey) {
        return a.badgeSortKey.localeCompare(b.badgeSortKey);
      }
      if (a.badgeSortKey) return -1;
      if (b.badgeSortKey) return 1;
      return a.fullName.localeCompare(b.fullName, "bn");
    });

    const maxSortOrder = activeGroups.reduce(
      (acc, g) => Math.max(acc, g.sortOrder),
      -1
    );
    let nextSortOrder = maxSortOrder + 1;

    const createdGroupIds: string[] = [];
    const actorId = actor?.id ?? LOCAL_OWNER.id;

    for (const leader of unassignedLeaders) {
      // Invariant safeguard: candidate cannot be an active roster member in another active group
      const [existingMembership] = await tx
        .select({ id: groupMemberships.id })
        .from(groupMemberships)
        .innerJoin(groups, eq(groupMemberships.groupId, groups.id))
        .where(
          and(
            eq(groupMemberships.personId, leader.id),
            eq(groupMemberships.status, "active"),
            eq(groups.status, "active")
          )
        )
        .limit(1);

      if (existingMembership) {
        // Skip auto-creation if they are in another group's roster
        continue;
      }

      // If leader already has an archived group, reactivate it and restore its memberships
      const [archivedGroup] = await tx
        .select({ id: groups.id })
        .from(groups)
        .where(
          and(
            eq(groups.leaderPersonId, leader.id),
            eq(groups.status, "archived")
          )
        )
        .limit(1);

      if (archivedGroup) {
        await tx
          .update(groups)
          .set({
            status: "active",
            sortOrder: nextSortOrder++,
            updatedById: actorId,
            updatedAt: new Date(),
          })
          .where(eq(groups.id, archivedGroup.id));

        await tx
          .update(groupMemberships)
          .set({
            status: "active",
            leftAt: null,
            updatedAt: new Date(),
          })
          .where(
            and(
              eq(groupMemberships.groupId, archivedGroup.id),
              eq(groupMemberships.status, "inactive")
            )
          );

        createdGroupIds.push(archivedGroup.id);

        await recordAuditEvent(tx, {
          actorUserId: actorId,
          action: "group.reactivated",
          entityType: "group",
          entityId: archivedGroup.id,
          afterState: {
            id: archivedGroup.id,
            leaderPersonId: leader.id,
            status: "active",
          },
        });
        continue;
      }

      const [newGroup] = await tx
        .insert(groups)
        .values({
          leaderPersonId: leader.id,
          exportSlugOverride: null,
          sortOrder: nextSortOrder++,
          status: "active",
          createdById: actorId,
          updatedById: actorId,
        })
        .returning();

      createdGroupIds.push(newGroup.id);

      await recordAuditEvent(tx, {
        actorUserId: actorId,
        action: "group.created",
        entityType: "group",
        entityId: newGroup.id,
        afterState: {
          id: newGroup.id,
          leaderPersonId: newGroup.leaderPersonId,
          leaderName: leader.fullName,
          status: newGroup.status,
          autoReconciled: true,
        },
      });
    }

    return {
      createdCount: createdGroupIds.length,
      groupIds: createdGroupIds,
    };
  };

  if (externalTx) {
    return await runner(externalTx);
  }
  return await db.transaction(runner);
}

/**
 * Lists all groups with their leader, assistant leader (if designated),
 * member counts, and computed export slugs.
 */
export async function listGroups(filters?: {
  status?: RecordStatus;
}): Promise<GroupListItem[]> {
  const targetStatus: RecordStatus = filters?.status ?? "active";

  if (targetStatus === "active") {
    // Transparently reconcile any unassigned group leaders into groups
    await reconcileGroupLeaderGroups();
  }

  const groupRows = await db
    .select({
      id: groups.id,
      leaderPersonId: groups.leaderPersonId,
      exportSlugOverride: groups.exportSlugOverride,
      sortOrder: groups.sortOrder,
      status: groups.status,
      createdAt: groups.createdAt,
      updatedAt: groups.updatedAt,
      leaderId: people.id,
      leaderName: people.fullName,
      leaderAnsarId: people.ansarId,
      leaderPhone: people.phone,
      leaderBadge: people.badgeNoOriginal,
      leaderBadgeSortKey: people.badgeSortKey,
    })
    .from(groups)
    .innerJoin(people, eq(groups.leaderPersonId, people.id))
    .where(eq(groups.status, targetStatus))
    .orderBy(asc(groups.sortOrder), asc(groups.createdAt));

  if (groupRows.length === 0) {
    return [];
  }

  const groupIds = groupRows.map((g) => g.id);

  // Fetch all active memberships for these groups
  const membershipRows = await db
    .select({
      id: groupMemberships.id,
      groupId: groupMemberships.groupId,
      personId: groupMemberships.personId,
      membershipRole: groupMemberships.membershipRole,
      status: groupMemberships.status,
      name: people.fullName,
      ansarId: people.ansarId,
      phone: people.phone,
      badge: people.badgeNoOriginal,
    })
    .from(groupMemberships)
    .innerJoin(people, eq(groupMemberships.personId, people.id))
    .where(
      and(
        inArray(groupMemberships.groupId, groupIds),
        eq(groupMemberships.status, "active")
      )
    );

  // Group memberships by groupId
  const membershipsByGroup = new Map<string, typeof membershipRows>();
  for (const m of membershipRows) {
    const list = membershipsByGroup.get(m.groupId) ?? [];
    list.push(m);
    membershipsByGroup.set(m.groupId, list);
  }

  return groupRows.map((row) => {
    const gMembers = membershipsByGroup.get(row.id) ?? [];
    const assistant = gMembers.find(
      (m) => m.membershipRole === "assistant_group_leader"
    );

    const computedSlug = computeGroupExportSlug(
      row.leaderBadge,
      row.leaderName,
      row.exportSlugOverride
    );

    return {
      id: row.id,
      leaderPersonId: row.leaderPersonId,
      exportSlugOverride: row.exportSlugOverride,
      sortOrder: row.sortOrder,
      status: row.status,
      createdAt: row.createdAt,
      updatedAt: row.updatedAt,
      leader: {
        id: row.leaderId,
        fullName: row.leaderName,
        ansarId: row.leaderAnsarId,
        phone: row.leaderPhone,
        badgeNoOriginal: row.leaderBadge,
        badgeSortKey: row.leaderBadgeSortKey,
      },
      assistantLeader: assistant
        ? {
            id: assistant.id,
            personId: assistant.personId,
            fullName: assistant.name,
            ansarId: assistant.ansarId,
            phone: assistant.phone,
            badgeNoOriginal: assistant.badge,
          }
        : null,
      memberCount: gMembers.length,
      missingBadgeCount: gMembers.filter((m) => !m.badge || !m.badge.trim()).length,
      computedExportSlug: computedSlug,
    };
  });
}

/**
 * Retrieves full group details including sorted roster.
 */
export const getGroupById = cache(async function getGroupById(
  id: string
): Promise<GroupDetailWithRoster | null> {
  const [groupRow] = await db
    .select({
      id: groups.id,
      leaderPersonId: groups.leaderPersonId,
      exportSlugOverride: groups.exportSlugOverride,
      status: groups.status,
      createdAt: groups.createdAt,
      updatedAt: groups.updatedAt,
      leaderId: people.id,
      leaderName: people.fullName,
      leaderAnsarId: people.ansarId,
      leaderPhone: people.phone,
      leaderBadge: people.badgeNoOriginal,
      leaderBadgeSortKey: people.badgeSortKey,
    })
    .from(groups)
    .innerJoin(people, eq(groups.leaderPersonId, people.id))
    .where(eq(groups.id, id));

  if (!groupRow) {
    return null;
  }

  // Fetch active memberships
  const membershipRows = await db
    .select({
      id: groupMemberships.id,
      groupId: groupMemberships.groupId,
      personId: groupMemberships.personId,
      membershipRole: groupMemberships.membershipRole,
      sortOrder: groupMemberships.sortOrder,
      status: groupMemberships.status,
      joinedAt: groupMemberships.joinedAt,
      name: people.fullName,
      ansarId: people.ansarId,
      codeNo: people.codeNo,
      phone: people.phone,
      badgeNoOriginal: people.badgeNoOriginal,
      badgeSortKey: people.badgeSortKey,
      fatherName: people.fatherName,
      motherName: people.motherName,
    })
    .from(groupMemberships)
    .innerJoin(people, eq(groupMemberships.personId, people.id))
    .where(
      and(
        eq(groupMemberships.groupId, id),
        eq(groupMemberships.status, "active")
      )
    )
    .orderBy(asc(groupMemberships.sortOrder));

  const rawRosterItems: GroupRosterMember[] = membershipRows.map((m) => ({
    id: m.id,
    personId: m.personId,
    name: m.name,
    badgeNo: m.badgeNoOriginal,
    membershipRole: m.membershipRole,
    sortOrder: m.sortOrder,
    ansarId: m.ansarId,
    codeNo: m.codeNo,
    phone: m.phone,
    fatherName: m.fatherName,
    motherName: m.motherName,
    designationName: null,
    joinedAt: m.joinedAt,
  }));

  const sortedRoster = sortRosterMembers(rawRosterItems);

  const assistant = sortedRoster.find(
    (m) => m.membershipRole === "assistant_group_leader"
  );

  const computedSlug = computeGroupExportSlug(
    groupRow.leaderBadge,
    groupRow.leaderName,
    groupRow.exportSlugOverride
  );

  return {
    id: groupRow.id,
    leaderPersonId: groupRow.leaderPersonId,
    exportSlugOverride: groupRow.exportSlugOverride,
    status: groupRow.status,
    createdAt: groupRow.createdAt,
    updatedAt: groupRow.updatedAt,
    leader: {
      id: groupRow.leaderId,
      fullName: groupRow.leaderName,
      ansarId: groupRow.leaderAnsarId,
      phone: groupRow.leaderPhone,
      badgeNoOriginal: groupRow.leaderBadge,
      badgeSortKey: groupRow.leaderBadgeSortKey,
    },
    assistantLeader: assistant
      ? {
          id: assistant.id,
          personId: assistant.personId,
          fullName: assistant.name,
          ansarId: assistant.ansarId,
          phone: assistant.phone,
          badgeNoOriginal: assistant.badgeNo,
        }
      : null,
    computedExportSlug: computedSlug,
    rosterMembers: sortedRoster,
  };
});

/**
 * Creates a new group with a designated group leader.
 */
export async function createGroup(
  input: {
    leaderPersonId: string;
    exportSlugOverride?: string | null;
  },
  actor: AuthenticatedActor
) {
  assertPermission(actor, "groups:create");

  return await db.transaction(async (tx) => {
    // Validate leader exists and is active
    const [candidate] = await tx
      .select({
        id: people.id,
        fullName: people.fullName,
        designationCategory: designations.category,
      })
      .from(people)
      .leftJoin(designations, eq(people.designationId, designations.id))
      .where(and(eq(people.id, input.leaderPersonId), eq(people.status, "active")));

    if (!candidate) {
      throw new GroupDomainError("মনোনীত গ্রুপ লিডার ব্যক্তি সক্রিয় রেকর্ড তালিকায় পাওয়া যায়নি।");
    }

    if (
      candidate.designationCategory === "deputy_head" ||
      candidate.designationCategory === "assistant_deputy_head"
    ) {
      throw new GroupDomainError("উপ-প্রধান বা সহকারী উপ-প্রধান কোনো গ্রুপের লিডার হতে পারেন না।");
    }

    // Invariant: candidate cannot already be leader of an active group
    const [existingLeaderGroup] = await tx
      .select({ id: groups.id })
      .from(groups)
      .where(
        and(
          eq(groups.leaderPersonId, input.leaderPersonId),
          eq(groups.status, "active")
        )
      );

    if (existingLeaderGroup) {
      throw new GroupDomainError("এই ব্যক্তি ইতিমধ্যে একটি সক্রিয় গ্রুপের গ্রুপ লিডার হিসেবে দায়িত্বপ্রাপ্ত রয়েছেন।");
    }

    // Invariant: candidate cannot be active member in any active group roster
    const [existingMembership] = await tx
      .select({ id: groupMemberships.id })
      .from(groupMemberships)
      .innerJoin(groups, eq(groupMemberships.groupId, groups.id))
      .where(
        and(
          eq(groupMemberships.personId, input.leaderPersonId),
          eq(groupMemberships.status, "active"),
          eq(groups.status, "active")
        )
      );

    if (existingMembership) {
      throw new GroupDomainError("এই ব্যক্তি ইতিমধ্যে একটি সক্রিয় গ্রুপ রোস্টারে সদস্য হিসেবে রয়েছেন, তাই লিডার করা যাবে না।");
    }

    // Two-way sync: Ensure candidate has designation category 'group_leader'
    if (candidate.designationCategory !== "group_leader") {
      const [glDesignation] = await tx
        .select({ id: designations.id })
        .from(designations)
        .where(eq(designations.category, "group_leader"))
        .limit(1);

      if (glDesignation) {
        await tx
          .update(people)
          .set({
            designationId: glDesignation.id,
            updatedAt: new Date(),
            updatedById: actor.id,
          })
          .where(eq(people.id, input.leaderPersonId));
      }
    }

    const [maxOrderRow] = await tx
      .select({ maxOrder: max(groups.sortOrder) })
      .from(groups)
      .where(eq(groups.status, "active"));
    const nextSortOrder = (maxOrderRow?.maxOrder ?? -1) + 1;

    const [newGroup] = await tx
      .insert(groups)
      .values({
        leaderPersonId: input.leaderPersonId,
        exportSlugOverride: input.exportSlugOverride?.trim() || null,
        sortOrder: nextSortOrder,
        status: "active",
        createdById: actor.id,
        updatedById: actor.id,
      })
      .returning();

    await recordAuditEvent(tx, {
      actorUserId: actor.id,
      action: "group.created",
      entityType: "group",
      entityId: newGroup.id,
      afterState: {
        id: newGroup.id,
        leaderPersonId: newGroup.leaderPersonId,
        leaderName: candidate.fullName,
        status: newGroup.status,
      },
    });

    return newGroup;
  });
}

/**
 * Creates multiple groups in bulk from an array of eligible leader person IDs.
 */
export async function createBulkGroups(
  input: {
    leaderPersonIds: string[];
  },
  actor: AuthenticatedActor
): Promise<{ createdCount: number; groupIds: string[] }> {
  assertPermission(actor, "groups:create");

  const uniqueLeaderIds = Array.from(new Set(input.leaderPersonIds));
  if (uniqueLeaderIds.length === 0) {
    throw new GroupDomainError("কমপক্ষে একজন লিডার নির্বাচন আবশ্যক।");
  }

  return await db.transaction(async (tx) => {
    // 1. Validate candidates exist and are active
    const candidates = await tx
      .select({
        id: people.id,
        fullName: people.fullName,
        designationCategory: designations.category,
      })
      .from(people)
      .leftJoin(designations, eq(people.designationId, designations.id))
      .where(and(inArray(people.id, uniqueLeaderIds), eq(people.status, "active")));

    if (candidates.length !== uniqueLeaderIds.length) {
      throw new GroupDomainError("এক বা একাধিক নির্বাচিত লিডার ব্যক্তি সক্রিয় তালিকায় পাওয়া যায়নি।");
    }

    for (const c of candidates) {
      if (
        c.designationCategory === "deputy_head" ||
        c.designationCategory === "assistant_deputy_head"
      ) {
        throw new GroupDomainError(
          `${c.fullName} উপ-প্রধান বা সহকারী উপ-প্রধান পদে রয়েছেন; তিনি গ্রুপ লিডার হতে পারেন না।`
        );
      }
    }

    // 2. Invariant: none of candidate is already leader of an active group
    const existingLeaderGroups = await tx
      .select({ leaderPersonId: groups.leaderPersonId })
      .from(groups)
      .where(
        and(
          inArray(groups.leaderPersonId, uniqueLeaderIds),
          eq(groups.status, "active")
        )
      );

    if (existingLeaderGroups.length > 0) {
      throw new GroupDomainError("নির্বাচিত এক বা একাধিক ব্যক্তি ইতিমধ্যে কোনো সক্রিয় গ্রুপের লিডার হিসেবে দায়িত্বপ্রাপ্ত।");
    }

    // 3. Invariant: none of candidate is active member in any active group roster
    const existingMemberships = await tx
      .select({ personId: groupMemberships.personId })
      .from(groupMemberships)
      .innerJoin(groups, eq(groupMemberships.groupId, groups.id))
      .where(
        and(
          inArray(groupMemberships.personId, uniqueLeaderIds),
          eq(groupMemberships.status, "active"),
          eq(groups.status, "active")
        )
      );

    if (existingMemberships.length > 0) {
      throw new GroupDomainError("নির্বাচিত এক বা একাধিক ব্যক্তি ইতিমধ্যে কোনো সক্রিয় গ্রুপের রোস্টারে সদস্য হিসেবে রয়েছেন।");
    }

    // Two-way sync: Ensure all candidates have designation category 'group_leader'
    const [glDesignation] = await tx
      .select({ id: designations.id })
      .from(designations)
      .where(eq(designations.category, "group_leader"))
      .limit(1);

    if (glDesignation) {
      await tx
        .update(people)
        .set({
          designationId: glDesignation.id,
          updatedAt: new Date(),
          updatedById: actor.id,
        })
        .where(inArray(people.id, uniqueLeaderIds));
    }

    const [maxOrderRow] = await tx
      .select({ maxOrder: max(groups.sortOrder) })
      .from(groups)
      .where(eq(groups.status, "active"));
    let nextSortOrder = (maxOrderRow?.maxOrder ?? -1) + 1;

    const candidateMap = new Map(candidates.map((c) => [c.id, c]));
    const createdGroupIds: string[] = [];

    for (const leaderId of uniqueLeaderIds) {
      const candidate = candidateMap.get(leaderId)!;
      const [newGroup] = await tx
        .insert(groups)
        .values({
          leaderPersonId: leaderId,
          exportSlugOverride: null,
          sortOrder: nextSortOrder++,
          status: "active",
          createdById: actor.id,
          updatedById: actor.id,
        })
        .returning();

      createdGroupIds.push(newGroup.id);

      await recordAuditEvent(tx, {
        actorUserId: actor.id,
        action: "group.created",
        entityType: "group",
        entityId: newGroup.id,
        afterState: {
          id: newGroup.id,
          leaderPersonId: newGroup.leaderPersonId,
          leaderName: candidate.fullName,
          status: newGroup.status,
          bulkBatch: true,
        },
      });
    }

    return {
      createdCount: createdGroupIds.length,
      groupIds: createdGroupIds,
    };
  });
}

/**
 * Adds an eligible person to a group roster.
 */
export async function addMemberToGroup(
  groupId: string,
  personId: string,
  role: GroupMembershipRole,
  actor: AuthenticatedActor,
  externalTx?: DbOrTx
) {
  assertPermission(actor, "groups:assign");

  const executeWithTx = async (tx: DbOrTx) => {
    // 1. Fetch group
    const [group] = await tx
      .select()
      .from(groups)
      .where(and(eq(groups.id, groupId), eq(groups.status, "active")));

    if (!group) {
      throw new GroupDomainError("গ্রুপটি পাওয়া যায়নি বা সক্রিয় নয়।");
    }

    // 2. Fetch candidate person
    const [person] = await tx
      .select({
        id: people.id,
        fullName: people.fullName,
        status: people.status,
        designationCategory: designations.category,
      })
      .from(people)
      .leftJoin(designations, eq(people.designationId, designations.id))
      .where(and(eq(people.id, personId), eq(people.status, "active")));

    if (!person) {
      throw new GroupDomainError("সদস্য প্রার্থী ব্যক্তি সক্রিয় রেকর্ড তালিকায় পাওয়া যায়নি।");
    }

    if (
      person.designationCategory === "deputy_head" ||
      person.designationCategory === "assistant_deputy_head"
    ) {
      throw new GroupDomainError("উপ-প্রধান বা সহকারী উপ-প্রধান কোনো গ্রুপের সদস্য হতে পারেন না।");
    }

    // 3. Fetch all active leaders to validate eligibility
    const activeLeaderRows = await tx
      .select({ leaderPersonId: groups.leaderPersonId })
      .from(groups)
      .where(eq(groups.status, "active"));
    const activeLeaderIds = new Set(activeLeaderRows.map((r) => r.leaderPersonId));

    // 4. Fetch person's current active memberships across all active groups
    const activeMemberships = await tx
      .select({
        personId: groupMemberships.personId,
        groupId: groupMemberships.groupId,
      })
      .from(groupMemberships)
      .innerJoin(groups, eq(groupMemberships.groupId, groups.id))
      .where(
        and(
          eq(groupMemberships.personId, personId),
          eq(groupMemberships.status, "active"),
          eq(groups.status, "active")
        )
      );

    const personGroupMap = new Map<string, string>();
    for (const m of activeMemberships) {
      personGroupMap.set(m.personId, m.groupId);
    }

    const eligibility = validateMembershipEligibility(
      personId,
      group.leaderPersonId,
      activeLeaderIds,
      personGroupMap,
      person.designationCategory
    );

    if (!eligibility.eligible) {
      throw new GroupDomainError(eligibility.reason ?? "অননুমোদিত সদস্য অন্তর্ভুক্তি।");
    }

    // 5. Determine sort order and role
    const currentActiveMembers = await tx
      .select({
        id: groupMemberships.id,
        sortOrder: groupMemberships.sortOrder,
        role: groupMemberships.membershipRole,
      })
      .from(groupMemberships)
      .where(
        and(
          eq(groupMemberships.groupId, groupId),
          eq(groupMemberships.status, "active")
        )
      )
      .orderBy(asc(groupMemberships.sortOrder));

    const finalRole: GroupMembershipRole = role;
    let nextSortOrder = 0;

    if (currentActiveMembers.length === 0) {
      // First member keeps their explicitly requested role (never auto-promoted to assistant)
      nextSortOrder = 0;
    } else if (finalRole === "assistant_group_leader") {
      // Explicitly added as assistant leader -> put at row 0, shift existing active members to sortOrder + 1
      nextSortOrder = 0;
      for (const m of currentActiveMembers) {
        await tx
          .update(groupMemberships)
          .set({
            sortOrder: m.sortOrder + 1,
            membershipRole: "regular_member",
            updatedAt: new Date(),
          })
          .where(eq(groupMemberships.id, m.id));
      }
    } else {
      const maxSortOrder = currentActiveMembers.reduce(
        (max, m) => Math.max(max, m.sortOrder ?? 0),
        -1
      );
      nextSortOrder = maxSortOrder + 1;
    }

    // 6. Check if an inactive membership record already exists in this group for this person
    const [existingInactive] = await tx
      .select()
      .from(groupMemberships)
      .where(
        and(
          eq(groupMemberships.groupId, groupId),
          eq(groupMemberships.personId, personId)
        )
      );

    let savedMembership;
    if (existingInactive) {
      const [updated] = await tx
        .update(groupMemberships)
        .set({
          membershipRole: finalRole,
          sortOrder: nextSortOrder,
          status: "active",
          leftAt: null,
          joinedAt: new Date(),
          updatedAt: new Date(),
        })
        .where(eq(groupMemberships.id, existingInactive.id))
        .returning();
      savedMembership = updated;
    } else {
      const [inserted] = await tx
        .insert(groupMemberships)
        .values({
          groupId,
          personId,
          membershipRole: finalRole,
          sortOrder: nextSortOrder,
          status: "active",
          createdById: actor.id,
        })
        .returning();
      savedMembership = inserted;
    }

    await recordAuditEvent(tx, {
      actorUserId: actor.id,
      action: "group_membership.added",
      entityType: "group_membership",
      entityId: savedMembership.id,
      afterState: {
        groupId,
        personId,
        personName: person.fullName,
        role: finalRole,
      },
    });

    return savedMembership;
  };

  if (externalTx) {
    return await executeWithTx(externalTx);
  }

  return await db.transaction(executeWithTx);
}

/**
 * Adds multiple members to a group in a single audited transaction.
 */
export async function addMembersToGroup(
  groupId: string,
  personIds: string[],
  actor: AuthenticatedActor
) {
  assertPermission(actor, "groups:assign");

  return await db.transaction(async (tx) => {
    if (personIds.length === 0) {
      return {
        addedCount: 0,
        skippedDeputyCount: 0,
        memberships: [],
      };
    }

    // 1. Fetch group
    const [group] = await tx
      .select()
      .from(groups)
      .where(and(eq(groups.id, groupId), eq(groups.status, "active")));

    if (!group) {
      throw new GroupDomainError("গ্রুপটি পাওয়া যায়নি বা সক্রিয় নয়।");
    }

    // 2. Inspect candidate designations to separate deputy heads
    const candidateRows = await tx
      .select({
        id: people.id,
        fullName: people.fullName,
        designationCategory: designations.category,
      })
      .from(people)
      .leftJoin(designations, eq(people.designationId, designations.id))
      .where(and(inArray(people.id, personIds), eq(people.status, "active")));

    const candidateMap = new Map(candidateRows.map((c) => [c.id, c]));

    const deputyPersonIds = new Set(
      candidateRows
        .filter(
          (c) =>
            c.designationCategory === "deputy_head" ||
            c.designationCategory === "assistant_deputy_head"
        )
        .map((c) => c.id)
    );

    const eligiblePersonIds = personIds.filter(
      (id) => candidateMap.has(id) && !deputyPersonIds.has(id)
    );

    if (eligiblePersonIds.length === 0) {
      return {
        addedCount: 0,
        skippedDeputyCount: deputyPersonIds.size,
        memberships: [],
      };
    }

    // 3. Fetch active leaders ONCE
    const activeLeaderRows = await tx
      .select({ leaderPersonId: groups.leaderPersonId })
      .from(groups)
      .where(eq(groups.status, "active"));
    const activeLeaderIds = new Set(activeLeaderRows.map((r) => r.leaderPersonId));

    // 4. Fetch any current active memberships for candidate IDs in ONE query
    const activeMemberships = await tx
      .select({
        personId: groupMemberships.personId,
        groupId: groupMemberships.groupId,
      })
      .from(groupMemberships)
      .innerJoin(groups, eq(groupMemberships.groupId, groups.id))
      .where(
        and(
          inArray(groupMemberships.personId, eligiblePersonIds),
          eq(groupMemberships.status, "active"),
          eq(groups.status, "active")
        )
      );

    const personGroupMap = new Map<string, string>();
    for (const m of activeMemberships) {
      personGroupMap.set(m.personId, m.groupId);
    }

    // 5. Get current max sort order for this group
    const maxSortRow = await tx
      .select({ maxSort: max(groupMemberships.sortOrder) })
      .from(groupMemberships)
      .where(
        and(
          eq(groupMemberships.groupId, groupId),
          eq(groupMemberships.status, "active")
        )
      );
    let nextSortOrder = (maxSortRow[0]?.maxSort ?? 0) + 1;

    // Filter by domain eligibility
    const validCandidateIds: string[] = [];
    for (const personId of eligiblePersonIds) {
      const candidate = candidateMap.get(personId);
      const eligibility = validateMembershipEligibility(
        personId,
        group.leaderPersonId,
        activeLeaderIds,
        personGroupMap,
        candidate?.designationCategory ?? null
      );
      if (eligibility.eligible) {
        validCandidateIds.push(personId);
      }
    }

    if (validCandidateIds.length === 0) {
      return {
        addedCount: 0,
        skippedDeputyCount: deputyPersonIds.size,
        memberships: [],
      };
    }

    // 6. Bulk insert all new memberships
    const valuesToInsert = validCandidateIds.map((personId) => ({
      groupId,
      personId,
      membershipRole: "regular_member" as const,
      sortOrder: nextSortOrder++,
      status: "active" as const,
      createdById: actor.id,
      updatedById: actor.id,
    }));

    const insertedMemberships = await tx
      .insert(groupMemberships)
      .values(valuesToInsert)
      .returning();

    // Record audit event
    await recordAuditEvent(tx, {
      entityType: "group",
      entityId: groupId,
      action: "groups:assign_members",
      actorUserId: actor.id,
      afterState: {
        groupId,
        addedCount: insertedMemberships.length,
        personIds: validCandidateIds,
      },
    });

    return {
      addedCount: insertedMemberships.length,
      skippedDeputyCount: deputyPersonIds.size,
      memberships: insertedMemberships,
    };
  });
}

/**
 * Returns a minimal active group summary for selection menus.
 */
export async function getActiveGroupsSummary(): Promise<
  Array<{
    id: string;
    leaderName: string;
    leaderBadge: string | null;
  }>
> {
  return await db
    .select({
      id: groups.id,
      leaderName: people.fullName,
      leaderBadge: people.badgeNoOriginal,
    })
    .from(groups)
    .innerJoin(people, eq(groups.leaderPersonId, people.id))
    .where(eq(groups.status, "active"))
    .orderBy(asc(people.badgeSortKey), asc(people.fullName));
}

/**
 * Sets an existing or new member as the Assistant Group Leader.
 * Demotes any existing assistant in the group to regular_member.
 */
export async function setAssistantGroupLeader(
  groupId: string,
  personId: string,
  actor: AuthenticatedActor
) {
  assertPermission(actor, "groups:assign");

  return await db.transaction(async (tx) => {
    // Check if person is already a member in this group
    const [existing] = await tx
      .select()
      .from(groupMemberships)
      .where(
        and(
          eq(groupMemberships.groupId, groupId),
          eq(groupMemberships.personId, personId),
          eq(groupMemberships.status, "active")
        )
      );

    // Demote any current active assistant
    await tx
      .update(groupMemberships)
      .set({
        membershipRole: "regular_member",
        updatedAt: new Date(),
      })
      .where(
        and(
          eq(groupMemberships.groupId, groupId),
          eq(groupMemberships.membershipRole, "assistant_group_leader"),
          eq(groupMemberships.status, "active")
        )
      );

    if (existing) {
      // Promote existing member to sortOrder 0 and shift others
      const otherMembers = await tx
        .select({ id: groupMemberships.id })
        .from(groupMemberships)
        .where(
          and(
            eq(groupMemberships.groupId, groupId),
            eq(groupMemberships.status, "active"),
            ne(groupMemberships.id, existing.id)
          )
        )
        .orderBy(asc(groupMemberships.sortOrder));

      await tx
        .update(groupMemberships)
        .set({
          sortOrder: 0,
          membershipRole: "assistant_group_leader",
          updatedAt: new Date(),
        })
        .where(eq(groupMemberships.id, existing.id));

      for (let i = 0; i < otherMembers.length; i++) {
        await tx
          .update(groupMemberships)
          .set({
            sortOrder: i + 1,
            membershipRole: "regular_member",
            updatedAt: new Date(),
          })
          .where(eq(groupMemberships.id, otherMembers[i].id));
      }
    } else {
      // If not yet in group, add as assistant
      await addMemberToGroup(groupId, personId, "assistant_group_leader", actor, tx);
    }

    await recordAuditEvent(tx, {
      actorUserId: actor.id,
      action: "group.assistant_leader_set",
      entityType: "group",
      entityId: groupId,
      afterState: {
        groupId,
        assistantLeaderPersonId: personId,
      },
    });
  });
}

/**
 * Demotes an assistant group leader back to a regular member.
 */
export async function demoteAssistantGroupLeader(
  groupId: string,
  personId: string,
  actor: AuthenticatedActor
) {
  assertPermission(actor, "groups:assign");

  return await db.transaction(async (tx) => {
    const [existing] = await tx
      .select()
      .from(groupMemberships)
      .where(
        and(
          eq(groupMemberships.groupId, groupId),
          eq(groupMemberships.personId, personId),
          eq(groupMemberships.membershipRole, "assistant_group_leader"),
          eq(groupMemberships.status, "active")
        )
      );

    if (!existing) {
      return null;
    }

    await tx
      .update(groupMemberships)
      .set({
        membershipRole: "regular_member",
        updatedAt: new Date(),
      })
      .where(eq(groupMemberships.id, existing.id));

    await recordAuditEvent(tx, {
      actorUserId: actor.id,
      action: "group.assistant_leader_set",
      entityType: "group",
      entityId: groupId,
      beforeState: {
        assistantLeaderPersonId: personId,
      },
      afterState: {
        groupId,
        assistantLeaderPersonId: null,
      },
    });

    return existing;
  });
}

/**
 * Normalizes roster sortOrder (0..N-1) while preserving each remaining member's existing role.
 * Never auto-promotes the next member to assistant_group_leader.
 */
async function normalizeGroupRosterRolesAndOrders(groupId: string, tx: DbOrTx) {
  const remaining = await tx
    .select({ id: groupMemberships.id })
    .from(groupMemberships)
    .where(
      and(
        eq(groupMemberships.groupId, groupId),
        eq(groupMemberships.status, "active")
      )
    )
    .orderBy(asc(groupMemberships.sortOrder));

  for (let i = 0; i < remaining.length; i++) {
    await tx
      .update(groupMemberships)
      .set({
        sortOrder: i,
        updatedAt: new Date(),
      })
      .where(eq(groupMemberships.id, remaining[i].id));
  }
}

/**
 * Reverts `assistant_group_leader` designation back to regular Ansar (`null`)
 * for personnel who are no longer in an active group roster as assistant.
 */
async function revertAssistantDesignationIfNeeded(
  personIds: string[],
  actorId: string,
  tx: DbOrTx,
  reason: string
) {
  const uniqueIds = Array.from(new Set(personIds));
  if (uniqueIds.length === 0) return;

  const assistants = await tx
    .select({
      id: people.id,
      designationId: people.designationId,
    })
    .from(people)
    .innerJoin(designations, eq(people.designationId, designations.id))
    .where(
      and(
        inArray(people.id, uniqueIds),
        eq(designations.category, "assistant_group_leader")
      )
    );

  if (assistants.length === 0) return;

  const now = new Date();
  const assistantIds = assistants.map((a) => a.id);

  await tx
    .update(people)
    .set({
      designationId: null,
      updatedAt: now,
      updatedById: actorId,
    })
    .where(inArray(people.id, assistantIds));

  for (const a of assistants) {
    await recordAuditEvent(tx, {
      actorUserId: actorId,
      action: "person.updated",
      entityType: "person",
      entityId: a.id,
      beforeState: {
        designationId: a.designationId,
      },
      afterState: {
        designationId: null,
        reason,
      },
    });
  }
}

/**
 * Soft removes a member from a group and normalizes remaining roster sortOrder without auto-promoting roles.
 * If the removed member holds the `assistant_group_leader` designation, it is reverted to Ansar (`null`).
 */
export async function removeMemberFromGroup(
  groupId: string,
  membershipId: string,
  actor: AuthenticatedActor
) {
  assertPermission(actor, "groups:assign");

  await db.transaction(async (tx) => {
    const [membership] = await tx
      .select()
      .from(groupMemberships)
      .where(
        and(
          eq(groupMemberships.id, membershipId),
          eq(groupMemberships.groupId, groupId)
        )
      );

    if (!membership) {
      throw new GroupDomainError("সদস্যপদ পাওয়া যায়নি।");
    }

    await tx
      .update(groupMemberships)
      .set({
        status: "inactive",
        leftAt: new Date(),
        updatedAt: new Date(),
      })
      .where(eq(groupMemberships.id, membershipId));

    await revertAssistantDesignationIfNeeded(
      [membership.personId],
      actor.id,
      tx,
      "removed_from_group"
    );

    await normalizeGroupRosterRolesAndOrders(groupId, tx);

    await recordAuditEvent(tx, {
      actorUserId: actor.id,
      action: "group_membership.removed",
      entityType: "group_membership",
      entityId: membershipId,
      beforeState: {
        groupId,
        personId: membership.personId,
        status: membership.status,
      },
      afterState: {
        status: "inactive",
      },
    });
  });
}

/**
 * Soft removes multiple members from their active groups and normalizes affected rosters.
 * Group leaders and personnel without an active group membership are safely skipped.
 */
export async function bulkRemoveMembersFromGroups(
  personIds: string[],
  actor: AuthenticatedActor
): Promise<{
  count: number;
  skippedLeaderCount: number;
  skippedUnassignedCount: number;
  affectedGroupIds: string[];
}> {
  assertPermission(actor, "groups:assign");

  const uniquePersonIds = Array.from(new Set(personIds));
  if (uniquePersonIds.length === 0) {
    return {
      count: 0,
      skippedLeaderCount: 0,
      skippedUnassignedCount: 0,
      affectedGroupIds: [],
    };
  }

  return await db.transaction(async (tx) => {
    const activeMemberships = await tx
      .select({
        id: groupMemberships.id,
        groupId: groupMemberships.groupId,
        personId: groupMemberships.personId,
        status: groupMemberships.status,
        leaderPersonId: groups.leaderPersonId,
      })
      .from(groupMemberships)
      .innerJoin(groups, eq(groupMemberships.groupId, groups.id))
      .where(
        and(
          inArray(groupMemberships.personId, uniquePersonIds),
          eq(groupMemberships.status, "active")
        )
      );

    const activePersonIds = new Set(activeMemberships.map((m) => m.personId));
    const skippedUnassignedCount = uniquePersonIds.filter(
      (id) => !activePersonIds.has(id)
    ).length;

    const leaderPersonIds = new Set<string>();
    const removable: typeof activeMemberships = [];

    for (const m of activeMemberships) {
      if (m.leaderPersonId === m.personId) {
        leaderPersonIds.add(m.personId);
      } else {
        removable.push(m);
      }
    }

    if (removable.length === 0) {
      return {
        count: 0,
        skippedLeaderCount: leaderPersonIds.size,
        skippedUnassignedCount,
        affectedGroupIds: [],
      };
    }

    const now = new Date();
    const removableIds = removable.map((m) => m.id);

    await tx
      .update(groupMemberships)
      .set({
        status: "inactive",
        leftAt: now,
        updatedAt: now,
      })
      .where(inArray(groupMemberships.id, removableIds));

    await revertAssistantDesignationIfNeeded(
      removable.map((m) => m.personId),
      actor.id,
      tx,
      "bulk_removed_from_group"
    );

    const affectedGroupIds = Array.from(new Set(removable.map((m) => m.groupId)));

    for (const groupId of affectedGroupIds) {
      await normalizeGroupRosterRolesAndOrders(groupId, tx);
    }

    for (const m of removable) {
      await recordAuditEvent(tx, {
        actorUserId: actor.id,
        action: "group_membership.removed",
        entityType: "group_membership",
        entityId: m.id,
        beforeState: {
          groupId: m.groupId,
          personId: m.personId,
          status: m.status,
        },
        afterState: {
          status: "inactive",
        },
      });
    }

    return {
      count: removable.length,
      skippedLeaderCount: leaderPersonIds.size,
      skippedUnassignedCount,
      affectedGroupIds,
    };
  });
}

/**
 * Atomically transfers a member from one group to another.
 */
export async function transferMember(
  sourceGroupId: string,
  targetGroupId: string,
  personId: string,
  actor: AuthenticatedActor
) {
  assertPermission(actor, "groups:assign");

  if (sourceGroupId === targetGroupId) {
    throw new GroupDomainError("একই গ্রুপে স্থানান্তর সম্ভব নয়।");
  }

  await db.transaction(async (tx) => {
    // Find active membership in source group
    const [sourceMembership] = await tx
      .select()
      .from(groupMemberships)
      .where(
        and(
          eq(groupMemberships.groupId, sourceGroupId),
          eq(groupMemberships.personId, personId),
          eq(groupMemberships.status, "active")
        )
      );

    if (!sourceMembership) {
      throw new GroupDomainError("উৎস গ্রুপে সক্রিয় সদস্যপদ পাওয়া যায়নি।");
    }

    // Deactivate in source group
    await tx
      .update(groupMemberships)
      .set({
        status: "inactive",
        leftAt: new Date(),
        updatedAt: new Date(),
      })
      .where(eq(groupMemberships.id, sourceMembership.id));

    await revertAssistantDesignationIfNeeded(
      [personId],
      actor.id,
      tx,
      "transferred_as_regular_member"
    );

    await normalizeGroupRosterRolesAndOrders(sourceGroupId, tx);

    // Add to target group using existing transaction
    await addMemberToGroup(targetGroupId, personId, "regular_member", actor, tx);

    await recordAuditEvent(tx, {
      actorUserId: actor.id,
      action: "group_membership.transferred",
      entityType: "group_membership",
      entityId: sourceMembership.id,
      beforeState: {
        sourceGroupId,
        personId,
      },
      afterState: {
        targetGroupId,
        personId,
      },
    });
  });
}

/**
 * Persistently reorders group roster members by IDs, assigning sortOrder 0..N-1
 * and automatically designating position 0 as assistant_group_leader.
 */
export async function reorderGroupMembers(
  groupId: string,
  orderedMemberIds: string[],
  actor: AuthenticatedActor,
  externalTx?: DbOrTx
) {
  assertPermission(actor, "groups:assign");

  const executeWithTx = async (tx: DbOrTx) => {
    const [group] = await tx
      .select()
      .from(groups)
      .where(and(eq(groups.id, groupId), eq(groups.status, "active")));

    if (!group) {
      throw new GroupDomainError("গ্রুপটি পাওয়া যায়নি বা সক্রিয় নয়।");
    }

    for (let i = 0; i < orderedMemberIds.length; i++) {
      const memberId = orderedMemberIds[i];
      const assignedRole: GroupMembershipRole =
        i === 0 ? "assistant_group_leader" : "regular_member";

      await tx
        .update(groupMemberships)
        .set({
          sortOrder: i,
          membershipRole: assignedRole,
          updatedAt: new Date(),
        })
        .where(
          and(
            eq(groupMemberships.id, memberId),
            eq(groupMemberships.groupId, groupId)
          )
        );
    }

    await recordAuditEvent(tx, {
      actorUserId: actor.id,
      action: "group_membership.reordered",
      entityType: "group",
      entityId: groupId,
      afterState: {
        groupId,
        orderedMemberIds,
      },
    });
  };

  if (externalTx) {
    return await executeWithTx(externalTx);
  }

  return await db.transaction(executeWithTx);
}

/**
 * Reorders groups by updating their sortOrder in sequence.
 * Preserves group leaders and roster members as-is (does not change assistant assignment).
 */
export async function reorderGroups(
  orderedGroupIds: string[],
  actor: AuthenticatedActor,
  externalTx?: DbOrTx
) {
  assertPermission(actor, "groups:assign");

  const executeWithTx = async (tx: DbOrTx) => {
    for (let i = 0; i < orderedGroupIds.length; i++) {
      const groupId = orderedGroupIds[i];
      await tx
        .update(groups)
        .set({
          sortOrder: i,
          updatedAt: new Date(),
          updatedById: actor.id,
        })
        .where(and(eq(groups.id, groupId), eq(groups.status, "active")));
    }

    await recordAuditEvent(tx, {
      actorUserId: actor.id,
      action: "group.reordered",
      entityType: "group",
      entityId: orderedGroupIds[0] || "all",
      afterState: {
        orderedGroupIds,
      },
    });
  };

  if (externalTx) {
    return await executeWithTx(externalTx);
  }

  return await db.transaction(executeWithTx);
}

/**
 * Updates the group leader.
 */
export async function updateGroupLeader(
  groupId: string,
  newLeaderPersonId: string,
  actor: AuthenticatedActor
) {
  assertPermission(actor, "groups:update");

  return await db.transaction(async (tx) => {
    const [group] = await tx
      .select()
      .from(groups)
      .where(and(eq(groups.id, groupId), eq(groups.status, "active")));

    if (!group) {
      throw new GroupDomainError("গ্রুপটি পাওয়া যায়নি বা সক্রিয় নয়।");
    }

    if (group.leaderPersonId === newLeaderPersonId) {
      return group;
    }

    // Validate new leader
    const [newLeader] = await tx
      .select({
        id: people.id,
        fullName: people.fullName,
        designationCategory: designations.category,
      })
      .from(people)
      .leftJoin(designations, eq(people.designationId, designations.id))
      .where(and(eq(people.id, newLeaderPersonId), eq(people.status, "active")));

    if (!newLeader) {
      throw new GroupDomainError("মনোনীত নতুন লিডার সক্রিয় নন।");
    }

    if (
      newLeader.designationCategory === "deputy_head" ||
      newLeader.designationCategory === "assistant_deputy_head"
    ) {
      throw new GroupDomainError("উপ-প্রধান বা সহকারী উপ-প্রধান কোনো গ্রুপের লিডার হতে পারেন না।");
    }

    // Check not leader of another group
    const [otherLeader] = await tx
      .select({ id: groups.id })
      .from(groups)
      .where(
        and(
          eq(groups.leaderPersonId, newLeaderPersonId),
          eq(groups.status, "active"),
          ne(groups.id, groupId)
        )
      );

    if (otherLeader) {
      throw new GroupDomainError("এই ব্যক্তি ইতিমধ্যে অন্য একটি সক্রিয় গ্রুপের লিডার।");
    }

    // Check not an active member in any group
    const [existingMember] = await tx
      .select({ id: groupMemberships.id })
      .from(groupMemberships)
      .innerJoin(groups, eq(groupMemberships.groupId, groups.id))
      .where(
        and(
          eq(groupMemberships.personId, newLeaderPersonId),
          eq(groupMemberships.status, "active"),
          eq(groups.status, "active")
        )
      );

    if (existingMember) {
      throw new GroupDomainError("এই ব্যক্তি ইতিমধ্যে একটি গ্রুপ রোস্টারে সদস্য হিসেবে রয়েছেন।");
    }

    // Two-way sync: Ensure new leader has designation category 'group_leader'
    const [glDesignation] = await tx
      .select({ id: designations.id })
      .from(designations)
      .where(eq(designations.category, "group_leader"))
      .limit(1);

    if (glDesignation) {
      await tx
        .update(people)
        .set({
          designationId: glDesignation.id,
          updatedAt: new Date(),
          updatedById: actor.id,
        })
        .where(eq(people.id, newLeaderPersonId));
    }

    // Two-way sync: Revert previous leader's designation to regular (null)
    await tx
      .update(people)
      .set({
        designationId: null,
        updatedAt: new Date(),
        updatedById: actor.id,
      })
      .where(eq(people.id, group.leaderPersonId));

    const [updated] = await tx
      .update(groups)
      .set({
        leaderPersonId: newLeaderPersonId,
        updatedById: actor.id,
        updatedAt: new Date(),
      })
      .where(eq(groups.id, groupId))
      .returning();

    await recordAuditEvent(tx, {
      actorUserId: actor.id,
      action: "group.leader_updated",
      entityType: "group",
      entityId: groupId,
      beforeState: { leaderPersonId: group.leaderPersonId },
      afterState: { leaderPersonId: newLeaderPersonId, leaderName: newLeader.fullName },
    });

    return updated;
  });
}

/**
 * Updates the export slug override.
 */
export async function updateGroupExportSlug(
  groupId: string,
  slugOverride: string | null,
  actor: AuthenticatedActor
) {
  assertPermission(actor, "groups:update");

  const [group] = await db
    .select()
    .from(groups)
    .where(eq(groups.id, groupId));

  if (!group) {
    throw new GroupDomainError("গ্রুপটি পাওয়া যায়নি।");
  }

  const cleanSlug = slugOverride?.trim() ? slugOverride.trim() : null;

  const [updated] = await db
    .update(groups)
    .set({
      exportSlugOverride: cleanSlug,
      updatedById: actor.id,
      updatedAt: new Date(),
    })
    .where(eq(groups.id, groupId))
    .returning();

  await recordAuditEvent(db, {
    actorUserId: actor.id,
    action: "group.slug_updated",
    entityType: "group",
    entityId: groupId,
    beforeState: { exportSlugOverride: group.exportSlugOverride },
    afterState: { exportSlugOverride: cleanSlug },
  });

  return updated;
}

/**
 * Lists active people who are eligible to be chosen as a Group Leader.
 * (Not currently a leader of an active group, not currently a member of an active group).
 */
export async function listEligibleLeaders(search?: string, limit?: number) {
  // Active leaders
  const activeLeaders = await db
    .select({ personId: groups.leaderPersonId })
    .from(groups)
    .where(eq(groups.status, "active"));
  const busyPersonIds = new Set(activeLeaders.map((r) => r.personId));

  // Active members
  const activeMembers = await db
    .select({ personId: groupMemberships.personId })
    .from(groupMemberships)
    .innerJoin(groups, eq(groupMemberships.groupId, groups.id))
    .where(
      and(
        eq(groupMemberships.status, "active"),
        eq(groups.status, "active")
      )
    );
  for (const m of activeMembers) {
    busyPersonIds.add(m.personId);
  }

  const conditions = [
    eq(people.status, "active"),
    sql`(${designations.category} IS NULL OR ${designations.category} NOT IN ('deputy_head', 'assistant_deputy_head'))`,
  ];
  if (busyPersonIds.size > 0) {
    conditions.push(notInArray(people.id, Array.from(busyPersonIds)));
  }

  if (search && search.trim().length > 0) {
    const term = `%${search.trim()}%`;
    conditions.push(
      or(
        ilike(people.fullName, term),
        ilike(people.ansarId, term),
        ilike(people.badgeNoOriginal, term),
        ilike(people.phone, term)
      )!
    );
  }

  const baseQuery = db
    .select({
      id: people.id,
      fullName: people.fullName,
      ansarId: people.ansarId,
      phone: people.phone,
      badgeNoOriginal: people.badgeNoOriginal,
    })
    .from(people)
    .leftJoin(designations, eq(people.designationId, designations.id))
    .where(and(...conditions))
    .orderBy(asc(people.fullName));

  const rows = limit && limit > 0 ? await baseQuery.limit(limit) : await baseQuery;

  return rows.filter((r) => !busyPersonIds.has(r.id));
}

/**
 * Counts the total number of active people eligible to become a group leader.
 */
export async function countEligibleLeaders(): Promise<number> {
  const activeLeaders = await db
    .select({ personId: groups.leaderPersonId })
    .from(groups)
    .where(eq(groups.status, "active"));
  const busyPersonIds = new Set(activeLeaders.map((r) => r.personId));

  const activeMembers = await db
    .select({ personId: groupMemberships.personId })
    .from(groupMemberships)
    .innerJoin(groups, eq(groupMemberships.groupId, groups.id))
    .where(
      and(
        eq(groupMemberships.status, "active"),
        eq(groups.status, "active")
      )
    );
  for (const m of activeMembers) {
    busyPersonIds.add(m.personId);
  }

  const conditions = [
    eq(people.status, "active"),
    sql`(${designations.category} IS NULL OR ${designations.category} NOT IN ('deputy_head', 'assistant_deputy_head'))`,
  ];
  if (busyPersonIds.size > 0) {
    conditions.push(notInArray(people.id, Array.from(busyPersonIds)));
  }

  const [result] = await db
    .select({ count: count() })
    .from(people)
    .leftJoin(designations, eq(people.designationId, designations.id))
    .where(and(...conditions));

  return Number(result?.count ?? 0);
}

/**
 * Lists active people who are eligible to join a group roster.
 * (Not the current leader, not a leader of any active group, not an active member in any group).
 */
export async function listEligibleMembers(
  groupId: string,
  search?: string,
  limit: number = 10
) {
  const [currentGroup] = await db
    .select({ leaderPersonId: groups.leaderPersonId })
    .from(groups)
    .where(eq(groups.id, groupId));

  const currentLeaderId = currentGroup?.leaderPersonId;

  const conditions = [
    eq(people.status, "active"),
    sql`(${designations.category} IS NULL OR ${designations.category} NOT IN ('deputy_head', 'assistant_deputy_head'))`,
    sql`NOT EXISTS (
      SELECT 1 FROM groups g
      WHERE g.leader_person_id = ${people.id} AND g.status = 'active'
    )`,
    sql`NOT EXISTS (
      SELECT 1 FROM group_memberships gm
      JOIN groups g ON gm.group_id = g.id
      WHERE gm.person_id = ${people.id} AND gm.status = 'active' AND g.status = 'active'
    )`,
  ];

  if (currentLeaderId) {
    conditions.push(ne(people.id, currentLeaderId));
  }

  if (search && search.trim().length > 0) {
    const raw = search.trim();
    const term = `%${raw}%`;
    const enTerm = `%${bnToEnDigits(raw)}%`;
    const bnTerm = `%${enToBnDigits(raw)}%`;

    conditions.push(
      or(
        ilike(people.fullName, term),
        ilike(people.ansarId, term),
        ilike(people.ansarId, enTerm),
        ilike(people.badgeNoOriginal, term),
        ilike(people.badgeNoOriginal, bnTerm),
        ilike(people.badgeNoOriginal, enTerm),
        ilike(people.phone, term),
        ilike(people.phone, enTerm)
      )!
    );
  }

  const rows = await db
    .select({
      id: people.id,
      fullName: people.fullName,
      ansarId: people.ansarId,
      phone: people.phone,
      badgeNoOriginal: people.badgeNoOriginal,
    })
    .from(people)
    .leftJoin(designations, eq(people.designationId, designations.id))
    .where(and(...conditions))
    .orderBy(asc(people.fullName))
    .limit(limit);

  return rows;
}
