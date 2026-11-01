import { db } from "@/server/db";
import { designations, people } from "@/server/db/schema";
import {
  and,
  asc,
  count,
  desc,
  eq,
  ilike,
  isNull,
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
import type {
  CreatePersonInput,
  PeopleQueryParams,
  UpdatePersonInput,
} from "../schemas/people-schemas";
import {
  createPersonSchema,
  peopleQuerySchema,
  updatePersonSchema,
} from "../schemas/people-schemas";

export async function findPeople(rawParams: PeopleQueryParams) {
  const params = peopleQuerySchema.parse(rawParams);
  const page = Math.max(1, params.page ?? 1);
  const pageSize = Math.min(100, Math.max(1, params.pageSize ?? 10));
  const offset = (page - 1) * pageSize;

  const conditions = [];

  // Status filter
  if (params.status === "active") {
    conditions.push(eq(people.status, "active"));
  } else if (params.status === "archived") {
    conditions.push(eq(people.status, "archived"));
  }

  // Designation filter
  if (params.designationId && params.designationId !== "all") {
    if (params.designationId === "none") {
      conditions.push(isNull(people.designationId));
    } else {
      conditions.push(eq(people.designationId, params.designationId));
    }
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

  // Sorting:
  // Default is organizational hierarchy:
  // Tier 1: উপ-প্রধান (deputy_head)
  // Tier 2: সহকারী উপ-প্রধান (assistant_deputy_head) ordered by position_order ASC
  // Tier 3: গ্রুপ লিডার (group_leader)
  // Tier 4: সাধারণ (assistant_group_leader and general members without designation)
  // Intra-tier: sorted naturally by badge number ASC, then full name ASC, then ID.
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
    .where(whereClause);

  // Items
  const items = await db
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

  return {
    items,
    total: Number(totalCount),
    page,
    pageSize,
    totalPages: Math.max(1, Math.ceil(Number(totalCount) / pageSize)),
  };
}

export async function getPersonById(id: string) {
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
      badgeTypeLabel: designations.badgeTypeLabel,
      status: people.status,
      createdAt: people.createdAt,
      updatedAt: people.updatedAt,
    })
    .from(people)
    .leftJoin(designations, eq(people.designationId, designations.id))
    .where(eq(people.id, id))
    .limit(1);

  return person ?? null;
}

export async function checkDuplicateAnsarId(
  ansarId: string,
  excludePersonId?: string
): Promise<boolean> {
  const trimmed = ansarId.trim().toUpperCase();
  if (!trimmed) {
    return false;
  }

  const conditions = [eq(people.ansarId, trimmed)];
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
  excludePersonId?: string;
}): Promise<{
  hasDuplicatePhone: boolean;
  hasDuplicateCodeNo: boolean;
  hasDuplicateBadgeNo: boolean;
}> {
  let hasDuplicatePhone = false;
  let hasDuplicateCodeNo = false;
  let hasDuplicateBadgeNo = false;

  const excludeCondition = input.excludePersonId
    ? ne(people.id, input.excludePersonId)
    : undefined;

  if (input.phone && input.phone.trim().length > 0) {
    const formattedPhone = formatBangladeshiPhone(input.phone);
    const [row] = await db
      .select({ id: people.id })
      .from(people)
      .where(
        and(
          eq(people.phone, formattedPhone),
          eq(people.status, "active"),
          excludeCondition
        )
      )
      .limit(1);
    hasDuplicatePhone = Boolean(row);
  }

  if (input.codeNo && input.codeNo.trim().length > 0) {
    const upperCode = input.codeNo.trim().toUpperCase();
    const [row] = await db
      .select({ id: people.id })
      .from(people)
      .where(
        and(
          eq(people.codeNo, upperCode),
          eq(people.status, "active"),
          excludeCondition
        )
      )
      .limit(1);
    hasDuplicateCodeNo = Boolean(row);
  }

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
    hasDuplicatePhone,
    hasDuplicateCodeNo,
    hasDuplicateBadgeNo,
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

    const [archived] = await tx
      .update(people)
      .set({
        status: "archived",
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
