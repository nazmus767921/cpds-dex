"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/server/db";
import { people } from "@/server/db/schema";
import { eq } from "drizzle-orm";
import { getCurrentActor } from "@/server/auth";
import {
  assertAuthenticatedActor,
  assertPermission,
} from "@/server/authorization";
import { recordAuditEvent } from "@/features/audit/services/audit-service";
import { checkDuplicateAnsarId } from "@/features/people/services/people-service";
import { computeBadgeSortKey } from "@/domain/people/badge-sorter";
import { formatBangladeshiPhone } from "@/domain/people/phone";

export type InlineEditableField =
  | "fullName"
  | "ansarId"
  | "badgeNoOriginal"
  | "codeNo"
  | "phone"
  | "fatherName"
  | "motherName";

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
  ]),
  value: z.string().nullable(),
});

export type UpdatePersonInlineFieldInput = z.infer<typeof inlineUpdateSchema>;

export async function updatePersonInlineFieldAction(
  rawInput: UpdatePersonInlineFieldInput
): Promise<{ success: boolean; error?: string; updatedValue?: string | null }> {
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
      if (!sanitizedValue || sanitizedValue.length === 0) {
        return { success: false, error: "আনসার আইডি খালি রাখা যাবে না।" };
      }
      sanitizedValue = sanitizedValue.toUpperCase();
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
      if (sanitizedValue) {
        sanitizedValue = sanitizedValue.toUpperCase();
        if (sanitizedValue.length > 50) {
          return {
            success: false,
            error: "কোড নং সর্বোচ্চ ৫০ অক্ষরের হতে পারে।",
          };
        }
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
    }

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

    revalidatePath("/groups");
    revalidatePath("/people");
    revalidatePath("/reports");

    return {
      success: true,
      updatedValue: (updatedRecord as Record<string, unknown>)[
        field
      ] as string | null,
    };
  } catch (err: unknown) {
    const message =
      err instanceof Error ? err.message : "তথ্য আপডেট করতে ব্যর্থ হয়েছে।";
    return { success: false, error: message };
  }
}
