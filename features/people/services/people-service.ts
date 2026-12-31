import { cache } from "react";
import { db } from "@/server/db";
import { designations, groupMemberships, groups, people } from "@/server/db/schema";
import {
  and,
  asc,
  count,
  desc,
  eq,
  ilike,
  inArray,
  isNotNull,
  isNull,
  max,
  ne,
  or,
  sql,
} from "drizzle-orm";
import {
  assertPermission,
  type AuthenticatedActor,
} from "@/server/authorization";
import { recordAuditEvent } from "@/features/audit/services/audit-service";
import { computeBadgeSortKey } from "@/domain/people/badge-sorter";
import { formatBangladeshiPhone } from "@/domain/people/phone";
import { formatAlphanumericCode } from "@/domain/people/code-formatter";
import { addMemberToGroup } from "@/features/groups/services/group-service";
import { assertSingletonDesignationAvailable } from "@/features/designations/services/designation-service";
import type {
  CreatePersonInput,
  PeopleMissingFieldType,
  PeopleQueryParams,
  UpdatePersonInput,
} from "../schemas/people-schemas";
import {
  createPersonSchema,
  peopleQuerySchema,
  updatePersonSchema,
} from "../schemas/people-schemas";

export interface PersonActiveGroup {
  groupId: string;
  leaderName: string;
  leaderBadge: string | null;
  role: "leader" | "assistant_group_leader" | "regular_member";
  isLeader: boolean;
  membershipId?: string | null;
}

export function buildMissingFieldsCondition(
  missing?: PeopleMissingFieldType[]
) {
  if (!missing || missing.length === 0) return undefined;

  const fieldSql = (field: Exclude<PeopleMissingFieldType, "any">) => {
    switch (field) {
      case "badge":
        return sql`(${people.badgeNoOriginal} IS NULL OR TRIM(${people.badgeNoOriginal}) = '')`;
      case "ansarId":
        return sql`(${people.ansarId} IS NULL OR TRIM(${people.ansarId}) = '')`;
      case "codeNo":
        return sql`(${people.codeNo} IS NULL OR TRIM(${people.codeNo}) = '')`;
      case "phone":
        return sql`(${people.phone} IS NULL OR TRIM(${people.phone}) = '')`;
      case "fatherName":
        return sql`(${people.fatherName} IS NULL OR TRIM(${people.fatherName}) = '')`;
      case "motherName":
        return sql`(${people.motherName} IS NULL OR TRIM(${people.motherName}) = '')`;
    }
  };

  if (missing.includes("any")) {
    return or(
      fieldSql("badge"),
      fieldSql("ansarId"),
      fieldSql("codeNo"),
      fieldSql("phone"),
      fieldSql("fatherName"),
      fieldSql("motherName")
    );
  }

  const clauses = missing.map((f) => fieldSql(f as Exclude<PeopleMissingFieldType, "any">));
  return clauses.length === 1 ? clauses[0] : or(...clauses);
}

export async function findPeople(rawParams: PeopleQueryParams) {
  const params = peopleQuerySchema.parse(rawParams);
  const page = Math.max(1, params.page ?? 1);
  const pageSize = Math.min(5000, Math.max(1, params.pageSize ?? 10));
  const offset = (page - 1) * pageSize;

  const conditions = [];

  // Filter chips or status
  if (params.filter === "archived") {
    conditions.push(eq(people.status, "archived"));
  } else if (params.filter === "unassigned") {
    conditions.push(
      sql`${people.status} = 'active'
        AND (${designations.category} IS NULL OR ${designations.category} NOT IN ('deputy_head', 'assistant_deputy_head'))
        AND NOT EXISTS (
          SELECT 1 FROM groups g
          WHERE g.leader_person_id = ${people.id} AND g.status = 'active'
        )
        AND NOT EXISTS (
          SELECT 1 FROM group_memberships gm
          JOIN groups g ON gm.group_id = g.id
          WHERE gm.person_id = ${people.id} AND gm.status = 'active' AND g.status = 'active'
        )`
    );
  } else if (params.filter === "no-badge") {
    conditions.push(
      sql`${people.status} = 'active' AND (${people.badgeNoOriginal} IS NULL OR TRIM(${people.badgeNoOriginal}) = '')`
    );
  } else if (params.filter === "duplicate-badge") {
    conditions.push(
      sql`${people.status} = 'active'
        AND ${people.badgeSortKey} IS NOT NULL
        AND ${people.badgeSortKey} != '~'
        AND ${people.badgeSortKey} IN (
          SELECT p2.badge_sort_key
          FROM people p2
          WHERE p2.status = 'active'
            AND p2.badge_sort_key IS NOT NULL
            AND p2.badge_sort_key != '~'
          GROUP BY p2.badge_sort_key
          HAVING COUNT(*) > 1
        )`
    );
  } else {
    // "all" or omitted
    if (params.status === "active") {
      conditions.push(eq(people.status, "active"));
    } else if (params.status === "archived") {
      conditions.push(eq(people.status, "archived"));
    }
  }

  // Designation filter
  if (params.designationId && params.designationId !== "all") {
    if (params.designationId === "none") {
      conditions.push(isNull(people.designationId));
    } else {
      conditions.push(eq(people.designationId, params.designationId));
    }
  }

  // Group filter
  if (params.groupId && params.groupId !== "all") {
    if (params.groupId === "assigned") {
      conditions.push(
        sql`(
          EXISTS (
            SELECT 1 FROM groups g
            WHERE g.leader_person_id = ${people.id} AND g.status = 'active'
          )
          OR EXISTS (
            SELECT 1 FROM group_memberships gm
            JOIN groups g ON gm.group_id = g.id
            WHERE gm.person_id = ${people.id} AND gm.status = 'active' AND g.status = 'active'
          )
        )`
      );
    } else if (params.groupId === "unassigned") {
      conditions.push(
        sql`NOT EXISTS (
            SELECT 1 FROM groups g
            WHERE g.leader_person_id = ${people.id} AND g.status = 'active'
          )
          AND NOT EXISTS (
            SELECT 1 FROM group_memberships gm
            JOIN groups g ON gm.group_id = g.id
            WHERE gm.person_id = ${people.id} AND gm.status = 'active' AND g.status = 'active'
          )`
      );
    } else {
      conditions.push(
        sql`(
          EXISTS (
            SELECT 1 FROM groups g
            WHERE g.id = ${params.groupId} AND g.leader_person_id = ${people.id} AND g.status = 'active'
          )
          OR EXISTS (
            SELECT 1 FROM group_memberships gm
            JOIN groups g ON gm.group_id = g.id
            WHERE gm.group_id = ${params.groupId} AND gm.person_id = ${people.id} AND gm.status = 'active' AND g.status = 'active'
          )
        )`
      );
    }
  }

  // Phone filter
  if (params.phoneFilter === "with-phone") {
    conditions.push(
      sql`${people.phone} IS NOT NULL AND TRIM(${people.phone}) != ''`
    );
  } else if (params.phoneFilter === "no-phone") {
    conditions.push(
      sql`(${people.phone} IS NULL OR TRIM(${people.phone}) = '')`
    );
  }

  // Missing info filter (OR semantics across selected fields)
  const missingCondition = buildMissingFieldsCondition(params.missing);
  if (missingCondition) {
    conditions.push(missingCondition);
  }

  // Search filter
  if (params.search && params.search.trim().length > 0) {
    const term = `%${params.search.trim()}%`;
    conditions.push(
      or(
        ilike(people.fullName, term),
        ilike(people.ansarId, term),
        ilike(people.phone, term),
        ilike(people.badgeNoOriginal, term),
        ilike(people.codeNo, term)
      )
    );
  }

  const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

  // Sorting
  const isAsc = params.sortOrder === "asc";
  let orderByClauses;

  if (params.sortBy === "badge") {
    orderByClauses = [
      isAsc ? asc(people.badgeSortKey) : desc(people.badgeSortKey),
      asc(people.fullName),
      asc(people.id),
    ];
  } else if (params.sortBy === "name") {
    orderByClauses = [
      isAsc ? asc(people.fullName) : desc(people.fullName),
      asc(people.badgeSortKey),
      asc(people.id),
    ];
  } else if (params.sortBy === "created_at") {
    orderByClauses = [
      isAsc ? asc(people.createdAt) : desc(people.createdAt),
      asc(people.id),
    ];
  } else {
    // "hierarchy" (Default)
    const hierarchyTierSql = sql`
      CASE 
        WHEN ${designations.category} = 'deputy_head' THEN 1
        WHEN ${designations.category} = 'assistant_deputy_head' THEN 2
        WHEN ${designations.category} = 'group_leader' THEN 3
        ELSE 4
      END
    `;
    orderByClauses = [
      asc(hierarchyTierSql),
      asc(designations.positionOrder),
      asc(people.badgeSortKey),
      asc(people.fullName),
      asc(people.id),
    ];
  }

  // Total count
  const [{ value: totalCount }] = await db
    .select({ value: count() })
    .from(people)
    .leftJoin(designations, eq(people.designationId, designations.id))
    .where(whereClause);

  // Items
  const rawItems = await db
    .select({
      id: people.id,
      fullName: people.fullName,
      ansarId: people.ansarId,
      codeNo: people.codeNo,
      phone: people.phone,
      badgeNoOriginal: people.badgeNoOriginal,
      badgeSortKey: people.badgeSortKey,
      fatherName: people.fatherName,
      motherName: people.motherName,
      designationId: people.designationId,
      designationNameBn: designations.nameBn,
      designationCategory: designations.category,
      badgeTypeLabel: designations.badgeTypeLabel,
      status: people.status,
      createdAt: people.createdAt,
      updatedAt: people.updatedAt,
    })
    .from(people)
    .leftJoin(designations, eq(people.designationId, designations.id))
    .where(whereClause)
    .orderBy(...orderByClauses)
    .limit(pageSize)
    .offset(offset);

  const personIds = rawItems.map((p) => p.id);
  const rawItemMap = new Map(rawItems.map((p) => [p.id, p]));
  const activeGroupMap = new Map<string, PersonActiveGroup>();

  if (personIds.length > 0) {
    // 1. Leader groups
    // If personIds is large (> 100, e.g. 5,000 for virtualized table views), query all active groups directly (typically ~36 rows)
    // to avoid generating an SQL statement with thousands of parameter placeholders ($1..$5000) in PGlite.
    const leaderRows =
      personIds.length <= 100
        ? await db
            .select({
              groupId: groups.id,
              leaderPersonId: groups.leaderPersonId,
            })
            .from(groups)
            .where(
              and(inArray(groups.leaderPersonId, personIds), eq(groups.status, "active"))
            )
        : await db
            .select({
              groupId: groups.id,
              leaderPersonId: groups.leaderPersonId,
            })
            .from(groups)
            .where(eq(groups.status, "active"));

    for (const l of leaderRows) {
      if (rawItemMap.has(l.leaderPersonId)) {
        const person = rawItemMap.get(l.leaderPersonId);
        activeGroupMap.set(l.leaderPersonId, {
          groupId: l.groupId,
          leaderName: person?.fullName ?? "",
          leaderBadge: person?.badgeNoOriginal ?? null,
          role: "leader",
          isLeader: true,
          membershipId: null,
        });
      }
    }

    // 2. Member groups (for people who aren't already leader)
    const memberBaseQuery = db
      .select({
        membershipId: groupMemberships.id,
        personId: groupMemberships.personId,
        groupId: groupMemberships.groupId,
        membershipRole: groupMemberships.membershipRole,
        leaderName: people.fullName,
        leaderBadge: people.badgeNoOriginal,
      })
      .from(groupMemberships)
      .innerJoin(
        groups,
        and(eq(groupMemberships.groupId, groups.id), eq(groups.status, "active"))
      )
      .innerJoin(people, eq(groups.leaderPersonId, people.id));

    const memberRows =
      personIds.length <= 100
        ? await memberBaseQuery.where(
            and(
              inArray(groupMemberships.personId, personIds),
              eq(groupMemberships.status, "active")
            )
          )
        : await memberBaseQuery.where(eq(groupMemberships.status, "active"));

    for (const m of memberRows) {
      if (rawItemMap.has(m.personId) && !activeGroupMap.has(m.personId)) {
        activeGroupMap.set(m.personId, {
          groupId: m.groupId,
          leaderName: m.leaderName,
          leaderBadge: m.leaderBadge,
          role: m.membershipRole,
          isLeader: false,
          membershipId: m.membershipId,
        });
      }
    }
  }

  const items = rawItems.map((p) => ({
    ...p,
    activeGroup: activeGroupMap.get(p.id) ?? null,
  }));

  return {
    items,
    total: Number(totalCount),
    page,
    pageSize,
    totalPages: Math.max(1, Math.ceil(Number(totalCount) / pageSize)),
  };
}

export interface PeopleMissingCounts {
  any: number;
  badge: number;
  ansarId: number;
  codeNo: number;
  phone: number;
  fatherName: number;
  motherName: number;
}

export interface PeopleFilterCounts {
  all: number;
  unassigned: number;
  noBadge: number;
  duplicateBadge: number;
  archived: number;
  missingCounts: PeopleMissingCounts;
}

export async function getPeopleFilterCounts(): Promise<PeopleFilterCounts> {
  const [row] = await db
    .select({
      all: sql<number>`COUNT(*) FILTER (WHERE ${people.status} = 'active')::int`,
      archived: sql<number>`COUNT(*) FILTER (WHERE ${people.status} = 'archived')::int`,
      noBadge: sql<number>`COUNT(*) FILTER (
        WHERE ${people.status} = 'active'
          AND (${people.badgeNoOriginal} IS NULL OR TRIM(${people.badgeNoOriginal}) = '')
      )::int`,
      missingAnsarId: sql<number>`COUNT(*) FILTER (
        WHERE ${people.status} = 'active'
          AND (${people.ansarId} IS NULL OR TRIM(${people.ansarId}) = '')
      )::int`,
      missingCodeNo: sql<number>`COUNT(*) FILTER (
        WHERE ${people.status} = 'active'
          AND (${people.codeNo} IS NULL OR TRIM(${people.codeNo}) = '')
      )::int`,
      missingPhone: sql<number>`COUNT(*) FILTER (
        WHERE ${people.status} = 'active'
          AND (${people.phone} IS NULL OR TRIM(${people.phone}) = '')
      )::int`,
      missingFatherName: sql<number>`COUNT(*) FILTER (
        WHERE ${people.status} = 'active'
          AND (${people.fatherName} IS NULL OR TRIM(${people.fatherName}) = '')
      )::int`,
      missingMotherName: sql<number>`COUNT(*) FILTER (
        WHERE ${people.status} = 'active'
          AND (${people.motherName} IS NULL OR TRIM(${people.motherName}) = '')
      )::int`,
      missingAny: sql<number>`COUNT(*) FILTER (
        WHERE ${people.status} = 'active'
          AND (
            (${people.badgeNoOriginal} IS NULL OR TRIM(${people.badgeNoOriginal}) = '')
            OR (${people.ansarId} IS NULL OR TRIM(${people.ansarId}) = '')
            OR (${people.codeNo} IS NULL OR TRIM(${people.codeNo}) = '')
            OR (${people.phone} IS NULL OR TRIM(${people.phone}) = '')
            OR (${people.fatherName} IS NULL OR TRIM(${people.fatherName}) = '')
            OR (${people.motherName} IS NULL OR TRIM(${people.motherName}) = '')
          )
      )::int`,
      unassigned: sql<number>`COUNT(*) FILTER (
        WHERE ${people.status} = 'active'
          AND (${designations.category} IS NULL OR ${designations.category} NOT IN ('deputy_head', 'assistant_deputy_head'))
          AND NOT EXISTS (
            SELECT 1 FROM groups g
            WHERE g.leader_person_id = ${people.id} AND g.status = 'active'
          )
          AND NOT EXISTS (
            SELECT 1 FROM group_memberships gm
            JOIN groups g ON gm.group_id = g.id
            WHERE gm.person_id = ${people.id} AND gm.status = 'active' AND g.status = 'active'
          )
      )::int`,
      duplicateBadge: sql<number>`COUNT(*) FILTER (
        WHERE ${people.status} = 'active'
          AND ${people.badgeSortKey} IS NOT NULL
          AND ${people.badgeSortKey} != '~'
          AND ${people.badgeSortKey} IN (
            SELECT p2.badge_sort_key
            FROM people p2
            WHERE p2.status = 'active'
              AND p2.badge_sort_key IS NOT NULL
              AND p2.badge_sort_key != '~'
            GROUP BY p2.badge_sort_key
            HAVING COUNT(*) > 1
          )
      )::int`,
    })
    .from(people)
    .leftJoin(designations, eq(people.designationId, designations.id));

  const noBadge = Number(row?.noBadge ?? 0);

  return {
    all: Number(row?.all ?? 0),
    unassigned: Number(row?.unassigned ?? 0),
    noBadge,
    duplicateBadge: Number(row?.duplicateBadge ?? 0),
    archived: Number(row?.archived ?? 0),
    missingCounts: {
      any: Number(row?.missingAny ?? 0),
      badge: noBadge,
      ansarId: Number(row?.missingAnsarId ?? 0),
      codeNo: Number(row?.missingCodeNo ?? 0),
      phone: Number(row?.missingPhone ?? 0),
      fatherName: Number(row?.missingFatherName ?? 0),
      motherName: Number(row?.missingMotherName ?? 0),
    },
  };
}

export const getPersonById = cache(async function getPersonById(id: string) {
  const [person] = await db
    .select({
      id: people.id,
      fullName: people.fullName,
      ansarId: people.ansarId,
      codeNo: people.codeNo,
      phone: people.phone,
      badgeNoOriginal: people.badgeNoOriginal,
      badgeSortKey: people.badgeSortKey,
      fatherName: people.fatherName,
      motherName: people.motherName,
      designationId: people.designationId,
      designationNameBn: designations.nameBn,
      designationCategory: designations.category,
      badgeTypeLabel: designations.badgeTypeLabel,
      status: people.status,
      createdAt: people.createdAt,
      updatedAt: people.updatedAt,
    })
    .from(people)
    .leftJoin(designations, eq(people.designationId, designations.id))
    .where(eq(people.id, id))
    .limit(1);

  if (!person) return null;

  // 1. Check if group leader
  const [leaderGroup] = await db
    .select({ id: groups.id })
    .from(groups)
    .where(and(eq(groups.leaderPersonId, person.id), eq(groups.status, "active")))
    .limit(1);

  if (leaderGroup) {
    return {
      ...person,
      activeGroup: {
        groupId: leaderGroup.id,
        leaderName: person.fullName,
        leaderBadge: person.badgeNoOriginal,
        role: "leader" as const,
        isLeader: true,
        membershipId: null,
      },
    };
  }

  // 2. Check if member
  const [memberGroup] = await db
    .select({
      membershipId: groupMemberships.id,
      groupId: groupMemberships.groupId,
      membershipRole: groupMemberships.membershipRole,
      leaderName: people.fullName,
      leaderBadge: people.badgeNoOriginal,
    })
    .from(groupMemberships)
    .innerJoin(
      groups,
      and(eq(groupMemberships.groupId, groups.id), eq(groups.status, "active"))
    )
    .innerJoin(people, eq(groups.leaderPersonId, people.id))
    .where(
      and(
        eq(groupMemberships.personId, person.id),
        eq(groupMemberships.status, "active")
      )
    )
    .limit(1);

  return {
    ...person,
    activeGroup: memberGroup
      ? {
          groupId: memberGroup.groupId,
          leaderName: memberGroup.leaderName,
          leaderBadge: memberGroup.leaderBadge,
          role: memberGroup.membershipRole,
          isLeader: false,
          membershipId: memberGroup.membershipId,
        }
      : null,
  };
});

export async function checkDuplicateAnsarId(
  ansarId: string,
  excludePersonId?: string
): Promise<boolean> {
  const formatted = formatAlphanumericCode(ansarId);
  if (!formatted) {
    return false;
  }

  const conditions = [eq(people.ansarId, formatted)];
  if (excludePersonId) {
    conditions.push(ne(people.id, excludePersonId));
  }

  const [existing] = await db
    .select({ id: people.id })
    .from(people)
    .where(and(...conditions))
    .limit(1);

  return Boolean(existing);
}

export async function checkDuplicateWarnings(input: {
  phone?: string | null;
  codeNo?: string | null;
  badgeNo?: string | null;
  ansarId?: string | null;
  excludePersonId?: string;
}): Promise<{
  hasDuplicatePhone: boolean;
  hasDuplicateCodeNo: boolean;
  hasDuplicateBadgeNo: boolean;
  hasDuplicateAnsarId: boolean;
}> {
  let hasDuplicateBadgeNo = false;
  let hasDuplicateAnsarId = false;

  const excludeCondition = input.excludePersonId
    ? ne(people.id, input.excludePersonId)
    : undefined;

  // Live duplicate check for unique Ansar ID
  if (input.ansarId && input.ansarId.trim().length > 0) {
    hasDuplicateAnsarId = await checkDuplicateAnsarId(input.ansarId, input.excludePersonId);
  }

  // Duplicate check for active badge numbers
  if (input.badgeNo && input.badgeNo.trim().length > 0) {
    const [row] = await db
      .select({ id: people.id })
      .from(people)
      .where(
        and(
          eq(people.badgeNoOriginal, input.badgeNo.trim()),
          eq(people.status, "active"),
          excludeCondition
        )
      )
      .limit(1);
    hasDuplicateBadgeNo = Boolean(row);
  }

  return {
    hasDuplicatePhone: false,
    hasDuplicateCodeNo: false,
    hasDuplicateBadgeNo,
    hasDuplicateAnsarId,
  };
}

export async function createPerson(
  rawInput: CreatePersonInput,
  actor: AuthenticatedActor
) {
  assertPermission(actor, "people:create");
  const input = createPersonSchema.parse(rawInput);

  // Duplicate Ansar ID check
  const isDuplicate = await checkDuplicateAnsarId(input.ansarId);
  if (isDuplicate) {
    throw new Error(
      `এই আনসার আইডিটি (${input.ansarId}) ইতিমধ্যে নিবন্ধিত রয়েছে।`
    );
  }

  const badgeSortKey = computeBadgeSortKey(input.badgeNoOriginal);

  try {
    return await db.transaction(async (tx) => {
      if (input.designationId) {
        await assertSingletonDesignationAvailable(tx, input.designationId);
      }

      const [inserted] = await tx
        .insert(people)
        .values({
          fullName: input.fullName.trim(),
          ansarId: input.ansarId.trim(),
          codeNo: input.codeNo ?? null,
          phone: input.phone ?? null,
          badgeNoOriginal: input.badgeNoOriginal ?? null,
          badgeSortKey,
          fatherName: input.fatherName ?? null,
          motherName: input.motherName ?? null,
          designationId: input.designationId ?? null,
          status: "active",
          createdById: actor.id,
          updatedById: actor.id,
        })
        .returning();

      await recordAuditEvent(tx, {
        actorUserId: actor.id,
        action: "person.created",
        entityType: "person",
        entityId: inserted.id,
        afterState: inserted,
      });

      if (input.designationId) {
        const [des] = await tx
          .select({ category: designations.category })
          .from(designations)
          .where(eq(designations.id, input.designationId))
          .limit(1);

        if (
          des?.category === "deputy_head" ||
          des?.category === "assistant_deputy_head"
        ) {
          if (input.groupId) {
            throw new Error(
              "উপ-প্রধান বা সহকারী উপ-প্রধান কোনো গ্রুপের সদস্য হতে পারেন না।"
            );
          }
        }

        if (des?.category === "group_leader") {
          if (input.groupId) {
            throw new Error(
              "গ্রুপ লিডার কোনো গ্রুপের সদস্য হতে পারেন না।"
            );
          }
        }

        if (des?.category === "assistant_group_leader" && !input.groupId) {
          throw new Error(
            "সহকারী গ্রুপ লিডার পদবি দেওয়ার জন্য ব্যক্তিকে প্রথমে একটি গ্রুপে যুক্ত করতে হবে।"
          );
        }

        if (des?.category === "group_leader") {
          const [maxOrderRow] = await tx
            .select({ maxOrder: max(groups.sortOrder) })
            .from(groups)
            .where(eq(groups.status, "active"));
          const nextSortOrder = (maxOrderRow?.maxOrder ?? -1) + 1;

          const [newGroup] = await tx
            .insert(groups)
            .values({
              leaderPersonId: inserted.id,
              exportSlugOverride: null,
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
              leaderPersonId: inserted.id,
              leaderName: inserted.fullName,
              status: newGroup.status,
              autoCreatedOnPersonCreate: true,
            },
          });
        }
      }

      if (input.groupId) {
        await addMemberToGroup(
          input.groupId,
          inserted.id,
          "regular_member",
          actor,
          tx
        );
      }

      return inserted;
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : String(err);
    if (message.includes("people_ansar_id_unique") || (err as { code?: string }).code === "23505") {
      throw new Error(
        `এই আনসার আইডিটি (${input.ansarId}) ইতিমধ্যে নিবন্ধিত রয়েছে।`
      );
    }
    throw err;
  }
}

export async function updatePerson(
  rawInput: UpdatePersonInput,
  actor: AuthenticatedActor
) {
  assertPermission(actor, "people:update");
  const input = updatePersonSchema.parse(rawInput);

  // Duplicate Ansar ID check
  const isDuplicate = await checkDuplicateAnsarId(input.ansarId, input.id);
  if (isDuplicate) {
    throw new Error(
      `এই আনসার আইডিটি (${input.ansarId}) ইতিমধ্যে নিবন্ধিত রয়েছে।`
    );
  }

  const badgeSortKey = computeBadgeSortKey(input.badgeNoOriginal);

  try {
    return await db.transaction(async (tx) => {
      const [beforeState] = await tx
        .select()
        .from(people)
        .where(eq(people.id, input.id))
        .limit(1);

      if (!beforeState) {
        throw new Error("ব্যক্তি রেকর্ডটি খুঁজে পাওয়া যায়নি।");
      }

      let beforeCategory: string | null = null;
      if (beforeState.designationId) {
        const [beforeDes] = await tx
          .select({ category: designations.category })
          .from(designations)
          .where(eq(designations.id, beforeState.designationId))
          .limit(1);
        beforeCategory = beforeDes?.category ?? null;
      }

      let newCategory: string | null = null;
      if (input.designationId) {
        const [des] = await tx
          .select({ category: designations.category })
          .from(designations)
          .where(eq(designations.id, input.designationId))
          .limit(1);
        newCategory = des?.category ?? null;

        if (
          newCategory === "deputy_head" ||
          newCategory === "assistant_deputy_head"
        ) {
          await assertSingletonDesignationAvailable(
            tx,
            input.designationId,
            input.id
          );

          // Check if person is active leader of any active group
          const [activeLeaderGroup] = await tx
            .select({ id: groups.id })
            .from(groups)
            .where(
              and(
                eq(groups.leaderPersonId, input.id),
                eq(groups.status, "active")
              )
            )
            .limit(1);

          // Check if person is active member of any active group
          const [activeMembership] = await tx
            .select({ id: groupMemberships.id })
            .from(groupMemberships)
            .innerJoin(groups, eq(groupMemberships.groupId, groups.id))
            .where(
              and(
                eq(groupMemberships.personId, input.id),
                eq(groupMemberships.status, "active"),
                eq(groups.status, "active")
              )
            )
            .limit(1);

          if (activeLeaderGroup || activeMembership) {
            throw new Error(
              "এই ব্যক্তি ইতিমধ্যে একটি গ্রুপে যুক্ত আছেন। পদবি পরিবর্তনের আগে তাকে গ্রুপ থেকে অপসারণ করুন।"
            );
          }
        } else if (newCategory === "group_leader") {
          // Check if person is active member of any group roster
          const [activeMembership] = await tx
            .select({ id: groupMemberships.id })
            .from(groupMemberships)
            .innerJoin(groups, eq(groupMemberships.groupId, groups.id))
            .where(
              and(
                eq(groupMemberships.personId, input.id),
                eq(groupMemberships.status, "active"),
                eq(groups.status, "active")
              )
            )
            .limit(1);

          if (activeMembership) {
            throw new Error(
              "এই ব্যক্তি ইতিমধ্যে একটি গ্রুপের রোস্টারে সদস্য হিসেবে যুক্ত আছেন। পদবি পরিবর্তনের আগে তাকে রোস্টার থেকে অপসারণ করুন।"
            );
          }
        } else if (newCategory === "assistant_group_leader") {
          // Assistant group leader designation requires an active group membership
          const [activeMembership] = await tx
            .select({ id: groupMemberships.id })
            .from(groupMemberships)
            .innerJoin(groups, eq(groupMemberships.groupId, groups.id))
            .where(
              and(
                eq(groupMemberships.personId, input.id),
                eq(groupMemberships.status, "active"),
                eq(groups.status, "active")
              )
            )
            .limit(1);

          if (!activeMembership) {
            throw new Error(
              "সহকারী গ্রুপ লিডার পদবি দেওয়ার জন্য ব্যক্তিকে প্রথমে একটি গ্রুপে যুক্ত করতে হবে।"
            );
          }
        }
      }

      // De-designation guard: if changing FROM group_leader to another role or none
      if (beforeCategory === "group_leader" && newCategory !== "group_leader") {
        const [activeGroup] = await tx
          .select({ id: groups.id })
          .from(groups)
          .where(
            and(
              eq(groups.leaderPersonId, input.id),
              eq(groups.status, "active")
            )
          )
          .limit(1);

        if (activeGroup) {
          const [memberCountRow] = await tx
            .select({ count: count() })
            .from(groupMemberships)
            .where(
              and(
                eq(groupMemberships.groupId, activeGroup.id),
                eq(groupMemberships.status, "active")
              )
            );
          const memberCount = Number(memberCountRow?.count ?? 0);

          if (memberCount > 0) {
            throw new Error(
              "এই ব্যক্তি গ্রুপ লিডার হিসেবে দায়িত্বপ্রাপ্ত এবং তার গ্রুপে সক্রিয় সদস্য রয়েছে। পদবি পরিবর্তনের পূর্বে গ্রুপের সদস্যদের অন্য গ্রুপে স্থানান্তর বা অপসারণ করুন।"
            );
          }

          // Auto-archive the empty group
          await tx
            .update(groups)
            .set({
              status: "archived",
              updatedAt: new Date(),
              updatedById: actor.id,
            })
            .where(eq(groups.id, activeGroup.id));

          await recordAuditEvent(tx, {
            actorUserId: actor.id,
            action: "group.archived",
            entityType: "group",
            entityId: activeGroup.id,
            beforeState: { status: "active", reason: "leader_dedesignated" },
            afterState: { status: "archived" },
          });
        }
      }

      const [updated] = await tx
        .update(people)
        .set({
          fullName: input.fullName.trim(),
          ansarId: input.ansarId.trim(),
          codeNo: input.codeNo ?? null,
          phone: input.phone ?? null,
          badgeNoOriginal: input.badgeNoOriginal ?? null,
          badgeSortKey,
          fatherName: input.fatherName ?? null,
          motherName: input.motherName ?? null,
          designationId: input.designationId ?? null,
          updatedById: actor.id,
          updatedAt: new Date(),
        })
        .where(eq(people.id, input.id))
        .returning();

      // If new designation is group_leader, ensure an active group exists for this person
      if (newCategory === "group_leader") {
        const [existingGroup] = await tx
          .select({ id: groups.id })
          .from(groups)
          .where(
            and(
              eq(groups.leaderPersonId, input.id),
              eq(groups.status, "active")
            )
          )
          .limit(1);

        if (!existingGroup) {
          const [maxOrderRow] = await tx
            .select({ maxOrder: max(groups.sortOrder) })
            .from(groups)
            .where(eq(groups.status, "active"));
          const nextSortOrder = (maxOrderRow?.maxOrder ?? -1) + 1;

          const [newGroup] = await tx
            .insert(groups)
            .values({
              leaderPersonId: input.id,
              exportSlugOverride: null,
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
              leaderPersonId: input.id,
              leaderName: updated.fullName,
              status: newGroup.status,
              autoCreatedOnDesignation: true,
            },
          });
        }
      }

      await recordAuditEvent(tx, {
        actorUserId: actor.id,
        action: "person.updated",
        entityType: "person",
        entityId: updated.id,
        beforeState,
        afterState: updated,
      });

      return updated;
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : String(err);
    if (message.includes("people_ansar_id_unique") || (err as { code?: string }).code === "23505") {
      throw new Error(
        `এই আনসার আইডিটি (${input.ansarId}) ইতিমধ্যে নিবন্ধিত রয়েছে।`
      );
    }
    throw err;
  }
}

export async function archivePerson(id: string, actor: AuthenticatedActor) {
  assertPermission(actor, "people:archive");

  return db.transaction(async (tx) => {
    const [beforeState] = await tx
      .select()
      .from(people)
      .where(eq(people.id, id))
      .limit(1);

    if (!beforeState) {
      throw new Error("ব্যক্তি রেকর্ডটি খুঁজে পাওয়া যায়নি।");
    }

    // Check if person leads an active group
    const [activeGroup] = await tx
      .select({ id: groups.id })
      .from(groups)
      .where(
        and(
          eq(groups.leaderPersonId, id),
          eq(groups.status, "active")
        )
      )
      .limit(1);

    if (activeGroup) {
      const [memberCountRow] = await tx
        .select({ count: count() })
        .from(groupMemberships)
        .where(
          and(
            eq(groupMemberships.groupId, activeGroup.id),
            eq(groupMemberships.status, "active")
          )
        );
      const memberCount = Number(memberCountRow?.count ?? 0);

      if (memberCount > 0) {
        throw new Error(
          "এই ব্যক্তি গ্রুপ লিডার হিসেবে দায়িত্বপ্রাপ্ত এবং তার গ্রুপে সক্রিয় সদস্য রয়েছে। রেকর্ড আর্কাইভ করার পূর্বে গ্রুপের সদস্যদের অন্য গ্রুপে স্থানান্তর বা অপসারণ করুন।"
        );
      }

      // Auto-archive the empty group
      await tx
        .update(groups)
        .set({
          status: "archived",
          updatedAt: new Date(),
          updatedById: actor.id,
        })
        .where(eq(groups.id, activeGroup.id));

      await recordAuditEvent(tx, {
        actorUserId: actor.id,
        action: "group.archived",
        entityType: "group",
        entityId: activeGroup.id,
        beforeState: { status: "active", reason: "leader_archived" },
        afterState: { status: "archived" },
      });
    }

    // Also inactivate any active memberships this person has in any group
    await tx
      .update(groupMemberships)
      .set({
        status: "inactive",
        leftAt: new Date(),
        updatedAt: new Date(),
      })
      .where(
        and(
          eq(groupMemberships.personId, id),
          eq(groupMemberships.status, "active")
        )
      );

    // Revert assistant_group_leader designation to regular Ansar (null) when removed from group on archive
    let shouldClearAssistantDesignation = false;
    if (beforeState.designationId) {
      const [des] = await tx
        .select({ category: designations.category })
        .from(designations)
        .where(eq(designations.id, beforeState.designationId))
        .limit(1);
      if (des?.category === "assistant_group_leader") {
        shouldClearAssistantDesignation = true;
      }
    }

    const [archived] = await tx
      .update(people)
      .set({
        status: "archived",
        ...(shouldClearAssistantDesignation ? { designationId: null } : {}),
        updatedById: actor.id,
        updatedAt: new Date(),
      })
      .where(eq(people.id, id))
      .returning();

    await recordAuditEvent(tx, {
      actorUserId: actor.id,
      action: "person.archived",
      entityType: "person",
      entityId: id,
      beforeState,
      afterState: archived,
    });

    return archived;
  });
}

export async function restorePerson(id: string, actor: AuthenticatedActor) {
  assertPermission(actor, "people:archive");

  return db.transaction(async (tx) => {
    const [beforeState] = await tx
      .select()
      .from(people)
      .where(eq(people.id, id))
      .limit(1);

    if (!beforeState) {
      throw new Error("ব্যক্তি রেকর্ডটি খুঁজে পাওয়া যায়নি।");
    }

    if (beforeState.designationId) {
      await assertSingletonDesignationAvailable(
        tx,
        beforeState.designationId,
        id
      );
    }

    const [restored] = await tx
      .update(people)
      .set({
        status: "active",
        updatedById: actor.id,
        updatedAt: new Date(),
      })
      .where(eq(people.id, id))
      .returning();

    await recordAuditEvent(tx, {
      actorUserId: actor.id,
      action: "person.restored",
      entityType: "person",
      entityId: id,
      beforeState,
      afterState: restored,
    });

    return restored;
  });
}

export async function bulkArchivePeople(
  personIds: string[],
  actor: AuthenticatedActor
) {
  assertPermission(actor, "people:archive");
  if (!personIds || personIds.length === 0) {
    return { count: 0 };
  }

  return await db.transaction(async (tx) => {
    const targetPeople = await tx
      .select()
      .from(people)
      .where(and(inArray(people.id, personIds), eq(people.status, "active")));

    if (targetPeople.length === 0) {
      return { count: 0 };
    }

    const validIds = targetPeople.map((p) => p.id);

    // Inactivate any active group memberships
    await tx
      .update(groupMemberships)
      .set({
        status: "inactive",
        leftAt: new Date(),
        updatedAt: new Date(),
      })
      .where(
        and(
          inArray(groupMemberships.personId, validIds),
          eq(groupMemberships.status, "active")
        )
      );

    // Revert assistant_group_leader designation to regular Ansar (null) when removed from group on archive
    const assistantRows = await tx
      .select({ id: people.id })
      .from(people)
      .innerJoin(designations, eq(people.designationId, designations.id))
      .where(
        and(
          inArray(people.id, validIds),
          eq(designations.category, "assistant_group_leader")
        )
      );
    const assistantIdSet = new Set(assistantRows.map((a) => a.id));

    if (assistantRows.length > 0) {
      await tx
        .update(people)
        .set({
          designationId: null,
          updatedById: actor.id,
          updatedAt: new Date(),
        })
        .where(inArray(people.id, assistantRows.map((a) => a.id)));
    }

    // Mark as archived
    await tx
      .update(people)
      .set({
        status: "archived",
        updatedById: actor.id,
        updatedAt: new Date(),
      })
      .where(inArray(people.id, validIds));

    for (const p of targetPeople) {
      await recordAuditEvent(tx, {
        actorUserId: actor.id,
        action: "person.archived",
        entityType: "person",
        entityId: p.id,
        beforeState: p,
        afterState: {
          ...p,
          status: "archived",
          ...(assistantIdSet.has(p.id) ? { designationId: null } : {}),
        },
      });
    }

    return { count: validIds.length };
  });
}

export async function bulkClearPeopleBadges(
  personIds: string[],
  actor: AuthenticatedActor
) {
  assertPermission(actor, "people:update");
  if (!personIds || personIds.length === 0) {
    return { count: 0 };
  }

  return await db.transaction(async (tx) => {
    const targetPeople = await tx
      .select()
      .from(people)
      .where(
        and(
          inArray(people.id, personIds),
          isNotNull(people.badgeNoOriginal),
          ne(people.badgeNoOriginal, "")
        )
      );

    if (targetPeople.length === 0) {
      return { count: 0 };
    }

    const validIds = targetPeople.map((p) => p.id);

    await tx
      .update(people)
      .set({
        badgeNoOriginal: null,
        badgeSortKey: null,
        updatedById: actor.id,
        updatedAt: new Date(),
      })
      .where(inArray(people.id, validIds));

    for (const p of targetPeople) {
      await recordAuditEvent(tx, {
        actorUserId: actor.id,
        action: "person.badge_cleared",
        entityType: "person",
        entityId: p.id,
        beforeState: { badgeNoOriginal: p.badgeNoOriginal },
        afterState: { badgeNoOriginal: null },
      });
    }

    return { count: validIds.length };
  });
}

export async function bulkAssignPeopleBadges(
  assignments: Array<{ personId: string; badgeNo: string }>,
  actor: AuthenticatedActor
) {
  assertPermission(actor, "people:update");
  if (!assignments || assignments.length === 0) {
    return { count: 0 };
  }

  return await db.transaction(async (tx) => {
    const personIds = assignments.map((a) => a.personId);
    const existingRows = await tx
      .select({
        id: people.id,
        badgeNoOriginal: people.badgeNoOriginal,
      })
      .from(people)
      .where(inArray(people.id, personIds));

    const existingMap = new Map(
      existingRows.map((row) => [row.id, row.badgeNoOriginal])
    );

    let updatedCount = 0;

    for (const item of assignments) {
      if (!existingMap.has(item.personId)) continue;
      const cleanBadge = item.badgeNo.trim();
      if (!cleanBadge) continue;

      const sortKey = computeBadgeSortKey(cleanBadge);
      const beforeBadge = existingMap.get(item.personId) ?? null;

      await tx
        .update(people)
        .set({
          badgeNoOriginal: cleanBadge,
          badgeSortKey: sortKey,
          updatedById: actor.id,
          updatedAt: new Date(),
        })
        .where(eq(people.id, item.personId));

      await recordAuditEvent(tx, {
        actorUserId: actor.id,
        action: "person.badge_assigned",
        entityType: "person",
        entityId: item.personId,
        beforeState: { badgeNoOriginal: beforeBadge },
        afterState: { badgeNoOriginal: cleanBadge },
      });

      updatedCount += 1;
    }

    return { count: updatedCount };
  });
}
