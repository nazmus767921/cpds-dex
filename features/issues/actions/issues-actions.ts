"use server";

import { revalidatePath } from "next/cache";
import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/server/db";
import { designations, groupMemberships, people } from "@/server/db/schema";
import { getCurrentActor } from "@/server/auth";
import {
  assertAuthenticatedActor,
  assertPermission,
} from "@/server/authorization";
import { recordAuditEvent } from "@/features/audit/services/audit-service";
import { CACHE_TAGS, invalidateCacheTags } from "@/server/cache/tags";
import { computeBadgeSortKey } from "@/domain/people/badge-sorter";
import { formatAlphanumericCode } from "@/domain/people/code-formatter";
import { formatBangladeshiPhone } from "@/domain/people/phone";
import {
  getIssuesSummary,
  getIssuesWorkbenchData,
} from "../services/issues-service";
import type { IssuesSummaryCounts, IssuesWorkbenchPayload } from "../types";

export type IssueActionResult<T = unknown> =
  | { success: true; data: T }
  | { success: false; error: string };

function revalidateIssuePaths() {
  invalidateCacheTags(
    CACHE_TAGS.people,
    CACHE_TAGS.groups,
    CACHE_TAGS.reports,
    CACHE_TAGS.designations
  );
  revalidatePath("/issues");
  revalidatePath("/dashboard");
  revalidatePath("/people");
  revalidatePath("/groups");
  revalidatePath("/reports");
}

export async function getIssuesWorkbenchAction(): Promise<
  IssueActionResult<IssuesWorkbenchPayload>
> {
  try {
    const actor = await getCurrentActor();
    const verified = assertAuthenticatedActor(actor);
    const data = await getIssuesWorkbenchData(verified);
    return { success: true, data };
  } catch (err: unknown) {
    return {
      success: false,
      error:
        err instanceof Error
          ? err.message
          : "সমস্যার তালিকা লোড করতে ব্যর্থ হয়েছে।",
    };
  }
}

export async function getIssuesSummaryAction(): Promise<
  IssueActionResult<IssuesSummaryCounts>
> {
  try {
    const actor = await getCurrentActor();
    const verified = assertAuthenticatedActor(actor);
    const data = await getIssuesSummary(verified);
    return { success: true, data };
  } catch (err: unknown) {
    return {
      success: false,
      error:
        err instanceof Error
          ? err.message
          : "সমস্যার সারসংক্ষেপ লোড করতে ব্যর্থ হয়েছে।",
    };
  }
}

const quickUpdateFieldSchema = z.object({
  personId: z.string().uuid("অবৈধ ব্যক্তি আইডি।"),
  field: z.enum([
    "badgeNoOriginal",
    "phone",
    "ansarId",
    "fatherName",
    "motherName",
  ]),
  value: z.string().trim().max(120),
});

export async function quickUpdateIssuePersonFieldAction(
  rawInput: z.infer<typeof quickUpdateFieldSchema>
): Promise<IssueActionResult<{ personId: string; value: string | null }>> {
  try {
    const actor = await getCurrentActor();
    const verified = assertAuthenticatedActor(actor);
    assertPermission(verified, "people:update");

    const parsed = quickUpdateFieldSchema.safeParse(rawInput);
    if (!parsed.success) {
      return {
        success: false,
        error: parsed.error.issues[0]?.message ?? "অবৈধ ইনপুট।",
      };
    }

    const { personId, field, value } = parsed.data;
    const cleanValue =
      field === "ansarId"
        ? formatAlphanumericCode(value) || null
        : field === "phone"
          ? formatBangladeshiPhone(value) || null
          : value.trim() || null;

    await db.transaction(async (tx) => {
      const [existing] = await tx
        .select({
          id: people.id,
          badgeNoOriginal: people.badgeNoOriginal,
          phone: people.phone,
          ansarId: people.ansarId,
          fatherName: people.fatherName,
          motherName: people.motherName,
        })
        .from(people)
        .where(eq(people.id, personId))
        .limit(1);

      if (!existing) {
        throw new Error("ব্যক্তি খুঁজে পাওয়া যায়নি।");
      }

      const updateSet: Record<string, unknown> = {
        updatedById: verified.id,
        updatedAt: new Date(),
      };

      if (field === "badgeNoOriginal") {
        updateSet.badgeNoOriginal = cleanValue;
        updateSet.badgeSortKey = cleanValue
          ? computeBadgeSortKey(cleanValue)
          : null;
      } else if (field === "phone") {
        updateSet.phone = cleanValue;
      } else if (field === "ansarId") {
        updateSet.ansarId = cleanValue;
      } else if (field === "fatherName") {
        updateSet.fatherName = cleanValue;
      } else if (field === "motherName") {
        updateSet.motherName = cleanValue;
      }

      await tx.update(people).set(updateSet).where(eq(people.id, personId));

      await recordAuditEvent(tx, {
        actorUserId: verified.id,
        action: `person.issue_quick_fix_${field}`,
        entityType: "person",
        entityId: personId,
        beforeState: { [field]: existing[field] },
        afterState: { [field]: cleanValue },
      });
    });

    revalidateIssuePaths();
    return { success: true, data: { personId, value: cleanValue } };
  } catch (err: unknown) {
    const code =
      (err as { code?: string; cause?: { code?: string } })?.code ??
      (err as { cause?: { code?: string } })?.cause?.code;
    if (code === "23505") {
      return {
        success: false,
        error: "এই আনসার আইডি ইতিমধ্যে অন্য একজনের নামে নিবন্ধিত আছে।",
      };
    }
    return {
      success: false,
      error:
        err instanceof Error
          ? err.message
          : "তথ্য সংরক্ষণ করতে সমস্যা হয়েছে।",
    };
  }
}

const assignDeputySchema = z.object({
  personId: z.string().uuid("অবৈধ ব্যক্তি আইডি।"),
});

export async function assignDeputyHeadAction(
  rawInput: z.infer<typeof assignDeputySchema>
): Promise<IssueActionResult<{ personId: string }>> {
  try {
    const actor = await getCurrentActor();
    const verified = assertAuthenticatedActor(actor);
    assertPermission(verified, "people:update");

    const parsed = assignDeputySchema.safeParse(rawInput);
    if (!parsed.success) {
      return {
        success: false,
        error: parsed.error.issues[0]?.message ?? "অবৈধ ইনপুট।",
      };
    }

    const { personId } = parsed.data;

    await db.transaction(async (tx) => {
      const [deputyDesig] = await tx
        .select({ id: designations.id })
        .from(designations)
        .where(
          and(
            eq(designations.category, "deputy_head"),
            eq(designations.isActive, true)
          )
        )
        .limit(1);

      if (!deputyDesig) {
        throw new Error(
          "সিস্টেমে সক্রিয় 'উপ-প্রধান' পদবি খুঁজে পাওয়া যায়নি।"
        );
      }

      const [existing] = await tx
        .select({ id: people.id, designationId: people.designationId })
        .from(people)
        .where(and(eq(people.id, personId), eq(people.status, "active")))
        .limit(1);

      if (!existing) {
        throw new Error("সক্রিয় আনসার খুঁজে পাওয়া যায়নি।");
      }

      await tx
        .update(people)
        .set({
          designationId: deputyDesig.id,
          updatedById: verified.id,
          updatedAt: new Date(),
        })
        .where(eq(people.id, personId));

      await recordAuditEvent(tx, {
        actorUserId: verified.id,
        action: "person.deputy_head_assigned",
        entityType: "person",
        entityId: personId,
        beforeState: { designationId: existing.designationId },
        afterState: { designationId: deputyDesig.id },
      });
    });

    revalidateIssuePaths();
    return { success: true, data: { personId } };
  } catch (err: unknown) {
    return {
      success: false,
      error:
        err instanceof Error
          ? err.message
          : "উপ-প্রধান নির্ধারণ করতে সমস্যা হয়েছে।",
    };
  }
}

const removeDeputyFromGroupSchema = z.object({
  personId: z.string().uuid("অবৈধ ব্যক্তি আইডি।"),
  groupId: z.string().uuid("অবৈধ গ্রুপ আইডি।"),
});

export async function removeDeputyFromGroupAction(
  rawInput: z.infer<typeof removeDeputyFromGroupSchema>
): Promise<IssueActionResult<{ personId: string; groupId: string }>> {
  try {
    const actor = await getCurrentActor();
    const verified = assertAuthenticatedActor(actor);
    assertPermission(verified, "groups:assign");

    const parsed = removeDeputyFromGroupSchema.safeParse(rawInput);
    if (!parsed.success) {
      return {
        success: false,
        error: parsed.error.issues[0]?.message ?? "অবৈধ ইনপুট।",
      };
    }

    const { personId, groupId } = parsed.data;

    await db.transaction(async (tx) => {
      const memberships = await tx
        .select({ id: groupMemberships.id })
        .from(groupMemberships)
        .where(
          and(
            eq(groupMemberships.groupId, groupId),
            eq(groupMemberships.personId, personId),
            eq(groupMemberships.status, "active")
          )
        );

      if (memberships.length === 0) {
        throw new Error(
          "এই ব্যক্তি গ্রুপ রোস্টারে সক্রিয় সদস্য হিসেবে নেই। যদি তিনি গ্রুপ লিডার হন তবে গ্রুপের লিডার পরিবর্তন করুন।"
        );
      }

      for (const m of memberships) {
        await tx
          .update(groupMemberships)
          .set({
            status: "inactive",
            leftAt: new Date(),
            updatedAt: new Date(),
          })
          .where(eq(groupMemberships.id, m.id));
      }

      await recordAuditEvent(tx, {
        actorUserId: verified.id,
        action: "group.deputy_removed_from_roster",
        entityType: "group",
        entityId: groupId,
        beforeState: { personId, status: "active" },
        afterState: { personId, status: "inactive" },
      });
    });

    revalidateIssuePaths();
    return { success: true, data: { personId, groupId } };
  } catch (err: unknown) {
    return {
      success: false,
      error:
        err instanceof Error
          ? err.message
          : "গ্রুপ থেকে সরাতে সমস্যা হয়েছে।",
    };
  }
}
