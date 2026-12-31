"use server";

import { revalidatePath } from "next/cache";
import { CACHE_TAGS, invalidateCacheTags } from "@/server/cache/tags";
import { z } from "zod";
import { db } from "@/server/db";
import { designations, groupMemberships, groups, people } from "@/server/db/schema";
import { and, count, eq, max } from "drizzle-orm";
import { getCurrentActor } from "@/server/auth";
import {
  assertAuthenticatedActor,
  assertPermission,
} from "@/server/authorization";
import { recordAuditEvent } from "@/features/audit/services/audit-service";
import { assertSingletonDesignationAvailable } from "@/features/designations/services/designation-service";
import { checkDuplicateAnsarId } from "@/features/people/services/people-service";
import { computeBadgeSortKey } from "@/domain/people/badge-sorter";
import { formatBangladeshiPhone } from "@/domain/people/phone";
import {
  formatAlphanumericCode,
  normalizeAlphanumericCodeOrNull,
} from "@/domain/people/code-formatter";

export type InlineEditableField =
  | "fullName"
  | "ansarId"
  | "badgeNoOriginal"
  | "codeNo"
  | "phone"
  | "fatherName"
  | "motherName"
  | "designationId";

const inlineUpdateSchema = z.object({
  personId: z.string().uuid("অবৈধ ব্যক্তি আইডি"),
  field: z.enum([
    "fullName",
    "ansarId",
    "badgeNoOriginal",
    "codeNo",
    "phone",
    "fatherName",
    "motherName",
    "designationId",
  ]),
  value: z.string().nullable(),
});

export type UpdatePersonInlineFieldInput = z.infer<typeof inlineUpdateSchema>;

export interface InlineUpdateResult {
  success: boolean;
  error?: string;
  updatedValue?: string | null;
  designationMeta?: {
    designationId: string | null;
    designationNameBn: string | null;
    designationCategory: string | null;
    badgeTypeLabel: "সবুজ" | "হলুদ" | "কমলা" | "লাল";
  };
}

export async function updatePersonInlineFieldAction(
  rawInput: UpdatePersonInlineFieldInput
): Promise<InlineUpdateResult> {
  try {
    const actor = await getCurrentActor();
    const verifiedActor = assertAuthenticatedActor(actor);
    assertPermission(verifiedActor, "people:update");

    const { personId, field, value } = inlineUpdateSchema.parse(rawInput);

    let sanitizedValue: string | null = value ? value.trim() : null;

    if (field === "fullName") {
      if (!sanitizedValue || sanitizedValue.length === 0) {
        return { success: false, error: "নাম খালি রাখা যাবে না।" };
      }
      if (sanitizedValue.length > 100) {
        return { success: false, error: "নাম সর্বোচ্চ ১০০ অক্ষরের হতে পারে।" };
      }
    } else if (field === "ansarId") {
      sanitizedValue = formatAlphanumericCode(sanitizedValue ?? "");
      if (!sanitizedValue || sanitizedValue.length === 0) {
        return { success: false, error: "আনসার আইডি খালি রাখা যাবে না।" };
      }
      if (sanitizedValue.length > 50) {
        return {
          success: false,
          error: "আনসার আইডি সর্বোচ্চ ৫০ অক্ষরের হতে পারে।",
        };
      }
      const isDuplicate = await checkDuplicateAnsarId(sanitizedValue, personId);
      if (isDuplicate) {
        return {
          success: false,
          error: `এই আনসার আইডিটি (${sanitizedValue}) ইতিমধ্যে নিবন্ধিত রয়েছে।`,
        };
      }
    } else if (field === "codeNo") {
      sanitizedValue = normalizeAlphanumericCodeOrNull(sanitizedValue);
      if (sanitizedValue && sanitizedValue.length > 50) {
        return {
          success: false,
          error: "কোড নং সর্বোচ্চ ৫০ অক্ষরের হতে পারে।",
        };
      }
    } else if (field === "phone") {
      if (sanitizedValue) {
        sanitizedValue = formatBangladeshiPhone(sanitizedValue);
        if (sanitizedValue.length > 30) {
          return {
            success: false,
            error: "মোবাইল নম্বর সর্বোচ্চ ৩০ অক্ষরের হতে পারে।",
          };
        }
      }
    } else if (field === "badgeNoOriginal") {
      if (sanitizedValue && sanitizedValue.length > 50) {
        return {
          success: false,
          error: "ব্যাজ নম্বর সর্বোচ্চ ৫০ অক্ষরের হতে পারে।",
        };
      }
    } else if (field === "fatherName" || field === "motherName") {
      if (sanitizedValue && sanitizedValue.length > 100) {
        return {
          success: false,
          error: "নাম সর্বোচ্চ ১০০ অক্ষরের হতে পারে।",
        };
      }
    } else if (field === "designationId") {
      if (sanitizedValue === "none" || sanitizedValue === "") {
        sanitizedValue = null;
      }
    }

    let resolvedDesignationMeta: InlineUpdateResult["designationMeta"] | undefined;

    // Execute update transactionally
    const updatedRecord = await db.transaction(async (tx) => {
      const [beforeState] = await tx
        .select()
        .from(people)
        .where(eq(people.id, personId))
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

      if (field === "designationId") {
        if (sanitizedValue) {
          const [des] = await tx
            .select({
              id: designations.id,
              nameBn: designations.nameBn,
              category: designations.category,
              badgeTypeLabel: designations.badgeTypeLabel,
            })
            .from(designations)
            .where(eq(designations.id, sanitizedValue))
            .limit(1);

          if (!des) {
            throw new Error("নির্বাচিত পদবি খুঁজে পাওয়া যায়নি।");
          }

          newCategory = des.category;

          if (
            des.category === "deputy_head" ||
            des.category === "assistant_deputy_head"
          ) {
            await assertSingletonDesignationAvailable(tx, des.id, personId);

            const [activeLeaderGroup] = await tx
              .select({ id: groups.id })
              .from(groups)
              .where(
                and(
                  eq(groups.leaderPersonId, personId),
                  eq(groups.status, "active")
                )
              )
              .limit(1);

            const [activeMembership] = await tx
              .select({ id: groupMemberships.id })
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

            if (activeLeaderGroup || activeMembership) {
              throw new Error(
                "এই ব্যক্তি ইতিমধ্যে একটি গ্রুপে যুক্ত আছেন। পদবি পরিবর্তনের আগে তাকে গ্রুপ থেকে অপসারণ করুন।"
              );
            }
          } else if (des.category === "group_leader") {
            // Check if person is active member of any group roster
            const [activeMembership] = await tx
              .select({ id: groupMemberships.id })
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

            if (activeMembership) {
              throw new Error(
                "এই ব্যক্তি ইতিমধ্যে একটি গ্রুপের রোস্টারে সদস্য হিসেবে যুক্ত আছেন। পদবি পরিবর্তনের আগে তাকে রোস্টার থেকে অপসারণ করুন।"
              );
            }
          } else if (des.category === "assistant_group_leader") {
            // Assistant group leader designation requires an active group membership
            const [activeMembership] = await tx
              .select({ id: groupMemberships.id })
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

            if (!activeMembership) {
              throw new Error(
                "সহকারী গ্রুপ লিডার পদবি দেওয়ার জন্য ব্যক্তিকে প্রথমে একটি গ্রুপে যুক্ত করতে হবে।"
              );
            }
          }

          resolvedDesignationMeta = {
            designationId: des.id,
            designationNameBn: des.nameBn,
            designationCategory: des.category,
            badgeTypeLabel: (des.badgeTypeLabel as "সবুজ" | "হলুদ" | "কমলা" | "লাল") ?? "লাল",
          };
        } else {
          newCategory = null;
          resolvedDesignationMeta = {
            designationId: null,
            designationNameBn: null,
            designationCategory: null,
            badgeTypeLabel: "লাল",
          };
        }

        // De-designation guard: if changing FROM group_leader to another role or none
        if (beforeCategory === "group_leader" && newCategory !== "group_leader") {
          const [activeGroup] = await tx
            .select({ id: groups.id })
            .from(groups)
            .where(
              and(
                eq(groups.leaderPersonId, personId),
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
              )
            ;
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
                updatedById: verifiedActor.id,
              })
              .where(eq(groups.id, activeGroup.id));

            await recordAuditEvent(tx, {
              actorUserId: verifiedActor.id,
              action: "group.archived",
              entityType: "group",
              entityId: activeGroup.id,
              beforeState: { status: "active", reason: "leader_dedesignated" },
              afterState: { status: "archived" },
            });
          }
        }
      }

      const updateData: Record<string, unknown> = {
        [field]: sanitizedValue,
        updatedById: verifiedActor.id,
        updatedAt: new Date(),
      };

      if (field === "badgeNoOriginal") {
        updateData.badgeSortKey = computeBadgeSortKey(sanitizedValue);
      }

      const [afterState] = await tx
        .update(people)
        .set(updateData)
        .where(eq(people.id, personId))
        .returning();

      // If new designation is group_leader, ensure an active group exists for this person
      if (field === "designationId" && newCategory === "group_leader") {
        const [existingGroup] = await tx
          .select({ id: groups.id })
          .from(groups)
          .where(
            and(
              eq(groups.leaderPersonId, personId),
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
              leaderPersonId: personId,
              exportSlugOverride: null,
              sortOrder: nextSortOrder,
              status: "active",
              createdById: verifiedActor.id,
              updatedById: verifiedActor.id,
            })
            .returning();

          await recordAuditEvent(tx, {
            actorUserId: verifiedActor.id,
            action: "group.created",
            entityType: "group",
            entityId: newGroup.id,
            afterState: {
              id: newGroup.id,
              leaderPersonId: personId,
              leaderName: afterState.fullName,
              status: newGroup.status,
              autoCreatedOnDesignation: true,
            },
          });
        }
      }

      await recordAuditEvent(tx, {
        actorUserId: verifiedActor.id,
        action: "person.updated",
        entityType: "person",
        entityId: personId,
        beforeState,
        afterState,
      });

      return afterState;
    });

    invalidateCacheTags(CACHE_TAGS.people, CACHE_TAGS.groups, CACHE_TAGS.reports);
    revalidatePath("/groups");
    revalidatePath("/people");
    revalidatePath("/reports");

    return {
      success: true,
      updatedValue: (updatedRecord as Record<string, unknown>)[
        field
      ] as string | null,
      designationMeta: resolvedDesignationMeta,
    };
  } catch (err: unknown) {
    const message =
      err instanceof Error ? err.message : "তথ্য আপডেট করতে ব্যর্থ হয়েছে।";
    return { success: false, error: message };
  }
}
