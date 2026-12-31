"use server";

import { revalidatePath } from "next/cache";
import { CACHE_TAGS, invalidateCacheTags } from "@/server/cache/tags";
import { eq, and, sql, or, inArray, isNotNull, ne } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/server/db";
import { people, groups, groupMemberships, designations } from "@/server/db/schema";
import { getCurrentActor } from "@/server/auth";
import { assertAuthenticatedActor, assertPermission, type AuthenticatedActor } from "@/server/authorization";
import { bnToEnDigits, computeBadgeSortKey } from "@/domain/people/badge-sorter";
import { addMemberToGroup } from "@/features/groups/services/group-service";
import { createPerson } from "@/features/people/services/people-service";
import { recordAuditEvent } from "@/features/audit/services/audit-service";
import {
  formatAlphanumericCode,
  normalizeAlphanumericCodeOrNull,
} from "@/domain/people/code-formatter";

export interface ExpressConflictPerson {
  id: string;
  fullName: string;
  ansarId: string | null;
  badgeNo: string | null;
  phone: string | null;
  designationNameBn: string | null;
  designationBadgeLabel: string | null;
  designationCategory: string | null;
}

export type ExpressCheckinConflict =
  | {
      type: "already_in_other_group";
      person: ExpressConflictPerson;
      existingGroup: {
        groupId: string;
        membershipId: string;
        membershipRole: string;
        leaderName: string;
        leaderBadge: string | null;
      };
    }
  | {
      type: "already_in_current_group";
      person: ExpressConflictPerson;
      existingGroup: {
        groupId: string;
        membershipId: string;
        membershipRole: string;
      };
    }
  | {
      type: "group_leader";
      person: ExpressConflictPerson;
      existingGroup: {
        groupId: string;
        isCurrentGroup: boolean;
      };
    }
  | {
      type: "restricted_designation";
      person: ExpressConflictPerson;
    };

export type ExpressActionResult<T = unknown> =
  | { success: true; data: T }
  | {
      success: false;
      error: string;
      notFound?: boolean;
      searchedId?: string;
      conflict?: ExpressCheckinConflict;
    };

const expressAddMemberSchema = z.object({
  groupId: z.string().min(1, "গ্রুপ আইডি আবশ্যক।"),
  ansarId: z
    .string()
    .trim()
    .transform((val) => formatAlphanumericCode(val))
    .refine((val) => val.length >= 1, "আনসার আইডি আবশ্যক।"),
});

const quickCreateAndAssignSchema = z.object({
  groupId: z.string().min(1, "গ্রুপ আইডি আবশ্যক।"),
  fullName: z.string().min(1, "নাম আবশ্যক।").max(100, "নাম সর্বোচ্চ ১০০ অক্ষরের হতে পারে।"),
  ansarId: z
    .string()
    .trim()
    .transform((val) => formatAlphanumericCode(val))
    .refine((val) => val.length >= 1, "আনসার আইডি আবশ্যক।")
    .refine((val) => val.length <= 50, "আনসার আইডি সর্বোচ্চ ৫০ অক্ষরের হতে পারে।"),
  codeNo: z
    .string()
    .trim()
    .optional()
    .nullable()
    .transform((val) => normalizeAlphanumericCodeOrNull(val))
    .refine((val) => val === null || val.length <= 50, "কোড নং সর্বোচ্চ ৫০ অক্ষরের হতে পারে।"),
  phone: z.string().max(30, "মোবাইল নম্বর সর্বোচ্চ ৩০ অক্ষরের হতে পারে।").nullable().optional(),
  fatherName: z.string().max(100, "পিতার নাম সর্বোচ্চ ১০০ অক্ষরের হতে পারে।").nullable().optional(),
  motherName: z.string().max(100, "মাতার নাম সর্বোচ্চ ১০০ অক্ষরের হতে পারে।").nullable().optional(),
});

const bulkAssignBadgesSchema = z.object({
  groupId: z.string().min(1, "গ্রুপ আইডি আবশ্যক।"),
  assignments: z.array(
    z.object({
      personId: z.string().min(1),
      badgeNo: z.string().min(1),
    })
  ).min(1, "কমপক্ষে একজন সদস্যের ব্যাজ নম্বর প্রদান করুন।"),
});

/**
 * Resolves structured conflict context when addMemberToGroup rejects a valid active person.
 * Runs only on the conflict/error path so normal barcode check-ins incur zero extra queries.
 */
async function resolveExpressCheckinConflict(
  currentGroupId: string,
  personId: string
): Promise<ExpressCheckinConflict | undefined> {
  try {
    const [personRow] = await db
      .select({
        id: people.id,
        fullName: people.fullName,
        ansarId: people.ansarId,
        badgeNo: people.badgeNoOriginal,
        phone: people.phone,
        designationNameBn: designations.nameBn,
        designationBadgeLabel: designations.badgeTypeLabel,
        designationCategory: designations.category,
      })
      .from(people)
      .leftJoin(designations, eq(people.designationId, designations.id))
      .where(eq(people.id, personId))
      .limit(1);

    if (!personRow) return undefined;

    if (
      personRow.designationCategory === "deputy_head" ||
      personRow.designationCategory === "assistant_deputy_head"
    ) {
      return {
        type: "restricted_designation",
        person: personRow,
      };
    }

    const [leaderGroup] = await db
      .select({ id: groups.id })
      .from(groups)
      .where(and(eq(groups.leaderPersonId, personId), eq(groups.status, "active")))
      .limit(1);

    if (leaderGroup) {
      return {
        type: "group_leader",
        person: personRow,
        existingGroup: {
          groupId: leaderGroup.id,
          isCurrentGroup: leaderGroup.id === currentGroupId,
        },
      };
    }

    const [membership] = await db
      .select({
        membershipId: groupMemberships.id,
        membershipRole: groupMemberships.membershipRole,
        groupId: groupMemberships.groupId,
        leaderPersonId: groups.leaderPersonId,
      })
      .from(groupMemberships)
      .innerJoin(groups, eq(groupMemberships.groupId, groups.id))
      .where(
        and(
          eq(groupMemberships.personId, personId),
          eq(groupMemberships.status, "active"),
          eq(groups.status, "active")
        )
      )
      .limit(1);

    if (!membership) return undefined;

    if (membership.groupId === currentGroupId) {
      return {
        type: "already_in_current_group",
        person: personRow,
        existingGroup: {
          groupId: membership.groupId,
          membershipId: membership.membershipId,
          membershipRole: membership.membershipRole,
        },
      };
    }

    const [leader] = await db
      .select({
        fullName: people.fullName,
        badgeNo: people.badgeNoOriginal,
      })
      .from(people)
      .where(eq(people.id, membership.leaderPersonId))
      .limit(1);

    return {
      type: "already_in_other_group",
      person: personRow,
      existingGroup: {
        groupId: membership.groupId,
        membershipId: membership.membershipId,
        membershipRole: membership.membershipRole,
        leaderName: leader?.fullName ?? "অজানা গ্রুপ প্রধান",
        leaderBadge: leader?.badgeNo ?? null,
      },
    };
  } catch {
    return undefined;
  }
}

/**
 * Direct worker function to add an active member by Ansar ID on behalf of an authenticated actor.
 * Used by expressAddMemberAction and the wireless companion barcode scanner.
 */
export async function expressAddMemberForActor(input: {
  groupId: string;
  ansarId: string;
  actor: AuthenticatedActor;
}): Promise<ExpressActionResult<{ id: string; fullName: string; ansarId: string | null }>> {
  let matchedPersonId: string | null = null;
  try {
    assertPermission(input.actor, "groups:assign");

    const cleanId = input.ansarId.trim();
    const formattedId = formatAlphanumericCode(cleanId);
    const enCleanId = bnToEnDigits(cleanId);

    // 1. Search for person by Ansar ID (case-insensitive, formatted, and digit-normalized)
    const matchingPeople = await db
      .select({
        id: people.id,
        fullName: people.fullName,
        ansarId: people.ansarId,
        status: people.status,
      })
      .from(people)
      .where(
        and(
          eq(people.status, "active"),
          or(
            sql`LOWER(${people.ansarId}) = LOWER(${cleanId})`,
            sql`LOWER(${people.ansarId}) = LOWER(${enCleanId})`,
            sql`LOWER(${people.ansarId}) = LOWER(${formattedId})`
          )
        )
      )
      .limit(1);

    const person = matchingPeople[0];
    if (!person) {
      return {
        success: false,
        notFound: true,
        searchedId: cleanId,
        error: `এই আইডি নম্বরের (${cleanId}) কোনো সক্রিয় সদস্য ডাটাবেজে পাওয়া যায়নি।`,
      };
    }

    matchedPersonId = person.id;

    // 2. Add member to group using standard service (enforces deputy invariants, leader checks, active memberships)
    await addMemberToGroup(input.groupId, person.id, "regular_member", input.actor);

    invalidateCacheTags(
      CACHE_TAGS.groups,
      CACHE_TAGS.group(input.groupId),
      CACHE_TAGS.people,
      CACHE_TAGS.reports
    );
    revalidatePath("/groups");
    revalidatePath(`/groups/${input.groupId}`);
    revalidatePath("/reports");

    return {
      success: true,
      data: {
        id: person.id,
        fullName: person.fullName,
        ansarId: person.ansarId,
      },
    };
  } catch (err: unknown) {
    const conflict = matchedPersonId
      ? await resolveExpressCheckinConflict(input.groupId, matchedPersonId)
      : undefined;

    return {
      success: false,
      error: err instanceof Error ? err.message : "সদস্য যুক্ত করতে ব্যর্থ হয়েছে।",
      ...(conflict ? { conflict } : {}),
    };
  }
}

/**
 * Rapidly adds an existing Ansar member to a group by their Ansar ID.
 */
export async function expressAddMemberAction(
  rawInput: z.infer<typeof expressAddMemberSchema>
): Promise<ExpressActionResult<{ id: string; fullName: string; ansarId: string | null }>> {
  try {
    const actor = await getCurrentActor();
    const verifiedActor = assertAuthenticatedActor(actor);

    const parsed = expressAddMemberSchema.safeParse(rawInput);
    if (!parsed.success) {
      return { success: false, error: parsed.error.issues[0]?.message ?? "অবৈধ ইনপুট।" };
    }

    return await expressAddMemberForActor({
      groupId: parsed.data.groupId,
      ansarId: parsed.data.ansarId,
      actor: verifiedActor,
    });
  } catch (err: unknown) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "সদস্য যুক্ত করতে ব্যর্থ হয়েছে।",
    };
  }
}

/**
 * Creates a brand new Ansar person record with full 6 administrative fields and immediately enrolls them into the active group.
 */
export async function quickCreateAndAssignMemberAction(
  rawInput: z.infer<typeof quickCreateAndAssignSchema>
): Promise<ExpressActionResult<{ id: string; fullName: string; ansarId: string }>> {
  try {
    const actor = await getCurrentActor();
    const verifiedActor = assertAuthenticatedActor(actor);
    assertPermission(verifiedActor, "groups:assign");
    assertPermission(verifiedActor, "people:create");

    const parsed = quickCreateAndAssignSchema.safeParse(rawInput);
    if (!parsed.success) {
      return { success: false, error: parsed.error.issues[0]?.message ?? "অবৈধ ইনপুট।" };
    }

    const { groupId, fullName, ansarId, codeNo, phone, fatherName, motherName } = parsed.data;

    // Create the person record in people directory
    const newPerson = await createPerson(
      {
        fullName: fullName.trim(),
        ansarId: ansarId.trim(),
        codeNo: codeNo?.trim() || null,
        phone: phone?.trim() || null,
        fatherName: fatherName?.trim() || null,
        motherName: motherName?.trim() || null,
        badgeNoOriginal: null,
        designationId: null,
      },
      verifiedActor
    );

    // Immediately enroll them into the current group
    await addMemberToGroup(groupId, newPerson.id, "regular_member", verifiedActor);

    invalidateCacheTags(
      CACHE_TAGS.groups,
      CACHE_TAGS.group(groupId),
      CACHE_TAGS.people,
      CACHE_TAGS.reports
    );
    revalidatePath("/people");
    revalidatePath("/groups");
    revalidatePath(`/groups/${groupId}`);
    revalidatePath("/reports");

    return {
      success: true,
      data: {
        id: newPerson.id,
        fullName: newPerson.fullName,
        ansarId: newPerson.ansarId ?? ansarId,
      },
    };
  } catch (err: unknown) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "নতুন সদস্য তৈরি ও গ্রুপে যুক্ত করতে ব্যর্থ হয়েছে।",
    };
  }
}

/**
 * Bulk updates badge numbers for members of a group and recalculates natural sort keys.
 */
export async function bulkAssignBadgesAction(
  rawInput: z.infer<typeof bulkAssignBadgesSchema>
): Promise<ExpressActionResult<{ count: number }>> {
  try {
    const actor = await getCurrentActor();
    const verifiedActor = assertAuthenticatedActor(actor);
    assertPermission(verifiedActor, "groups:assign");
    assertPermission(verifiedActor, "people:update");

    const parsed = bulkAssignBadgesSchema.safeParse(rawInput);
    if (!parsed.success) {
      return { success: false, error: parsed.error.issues[0]?.message ?? "অবৈধ ইনপুট।" };
    }

    const { groupId, assignments } = parsed.data;

    await db.transaction(async (tx) => {
      for (const item of assignments) {
        const cleanBadge = item.badgeNo.trim();
        const sortKey = computeBadgeSortKey(cleanBadge);

        await tx
          .update(people)
          .set({
            badgeNoOriginal: cleanBadge,
            badgeSortKey: sortKey,
            updatedAt: new Date(),
          })
          .where(eq(people.id, item.personId));
      }
    });

    invalidateCacheTags(
      CACHE_TAGS.groups,
      CACHE_TAGS.group(groupId),
      CACHE_TAGS.people,
      CACHE_TAGS.reports
    );
    revalidatePath("/groups");
    revalidatePath(`/groups/${groupId}`);
    revalidatePath("/reports");

    return {
      success: true,
      data: { count: assignments.length },
    };
  } catch (err: unknown) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "ব্যাজ নম্বর সংরক্ষণ করতে সমস্যা হয়েছে।",
    };
  }
}

const clearGroupBadgesSchema = z.object({
  groupId: z.string().min(1, "গ্রুপ আইডি আবশ্যক।"),
  includeLeader: z.boolean().default(false),
});

/**
 * Clears badge numbers for members of a group (and optionally leaders/assistants) and writes audit log.
 */
export async function clearGroupBadgesAction(
  rawInput: z.infer<typeof clearGroupBadgesSchema>
): Promise<ExpressActionResult<{ count: number }>> {
  try {
    const actor = await getCurrentActor();
    const verifiedActor = assertAuthenticatedActor(actor);
    assertPermission(verifiedActor, "groups:assign");
    assertPermission(verifiedActor, "people:update");

    const parsed = clearGroupBadgesSchema.safeParse(rawInput);
    if (!parsed.success) {
      return { success: false, error: parsed.error.issues[0]?.message ?? "অবৈধ ইনপুট।" };
    }

    const { groupId, includeLeader } = parsed.data;

    // 1. Fetch group details to get leader ID if requested
    const [group] = await db
      .select({
        id: groups.id,
        leaderPersonId: groups.leaderPersonId,
      })
      .from(groups)
      .where(eq(groups.id, groupId));

    if (!group) {
      return { success: false, error: "গ্রুপটি পাওয়া যায়নি।" };
    }

    // 2. Fetch target active memberships
    const memberships = await db
      .select({
        personId: groupMemberships.personId,
        membershipRole: groupMemberships.membershipRole,
      })
      .from(groupMemberships)
      .where(
        and(
          eq(groupMemberships.groupId, groupId),
          eq(groupMemberships.status, "active")
        )
      );

    const targetPersonIds: string[] = [];

    for (const m of memberships) {
      // If includeLeader is false, exclude assistant group leader as well as group leader
      if (!includeLeader && m.membershipRole === "assistant_group_leader") {
        continue;
      }
      targetPersonIds.push(m.personId);
    }

    if (includeLeader && group.leaderPersonId) {
      targetPersonIds.push(group.leaderPersonId);
    }

    if (targetPersonIds.length === 0) {
      return { success: true, data: { count: 0 } };
    }

    // 3. Find which ones currently have an assigned badge
    const targetPeople = await db
      .select({
        id: people.id,
        badgeNoOriginal: people.badgeNoOriginal,
      })
      .from(people)
      .where(
        and(
          inArray(people.id, targetPersonIds),
          isNotNull(people.badgeNoOriginal),
          ne(people.badgeNoOriginal, "")
        )
      );

    if (targetPeople.length === 0) {
      return { success: true, data: { count: 0 } };
    }

    const validIds = targetPeople.map((p) => p.id);

    // 4. Update in transaction & record audit
    await db.transaction(async (tx) => {
      await tx
        .update(people)
        .set({
          badgeNoOriginal: null,
          badgeSortKey: null,
          updatedById: verifiedActor.id,
          updatedAt: new Date(),
        })
        .where(inArray(people.id, validIds));

      await recordAuditEvent(tx, {
        actorUserId: verifiedActor.id,
        action: "group.badges_cleared",
        entityType: "group",
        entityId: groupId,
        beforeState: {
          clearedCount: validIds.length,
          personIds: validIds,
          includeLeader,
        },
        afterState: { clearedCount: validIds.length },
      });

      for (const p of targetPeople) {
        await recordAuditEvent(tx, {
          actorUserId: verifiedActor.id,
          action: "person.badge_cleared",
          entityType: "person",
          entityId: p.id,
          beforeState: { badgeNoOriginal: p.badgeNoOriginal },
          afterState: { badgeNoOriginal: null },
        });
      }
    });

    invalidateCacheTags(
      CACHE_TAGS.groups,
      CACHE_TAGS.group(groupId),
      CACHE_TAGS.people,
      CACHE_TAGS.reports
    );
    revalidatePath("/groups");
    revalidatePath(`/groups/${groupId}`);
    revalidatePath("/reports");
    revalidatePath("/people");

    return {
      success: true,
      data: { count: validIds.length },
    };
  } catch (err: unknown) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "ব্যাজ নম্বর মুছতে সমস্যা হয়েছে।",
    };
  }
}

/**
 * Returns all currently assigned non-empty badge numbers across active personnel in the system.
 */
export async function getActiveOccupiedBadgesAction(): Promise<string[]> {
  try {
    const actor = await getCurrentActor();
    const verifiedActor = assertAuthenticatedActor(actor);
    assertPermission(verifiedActor, "groups:view");

    const rows = await db
      .select({ badge: people.badgeNoOriginal })
      .from(people)
      .where(
        and(
          eq(people.status, "active"),
          sql`${people.badgeNoOriginal} IS NOT NULL AND TRIM(${people.badgeNoOriginal}) != ''`
        )
      );

    return rows.map((r) => r.badge!).filter(Boolean);
  } catch {
    return [];
  }
}
