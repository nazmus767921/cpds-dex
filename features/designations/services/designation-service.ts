import { cache } from "react";
import { db } from "@/server/db";
import { designations, people } from "@/server/db/schema";
import { asc, eq } from "drizzle-orm";
import type { AuthenticatedActor } from "@/server/authorization";
import { recordAuditEvent } from "@/features/audit/services/audit-service";

function toBnDigits(num: number): string {
  const bnDigits = ["০", "১", "২", "৩", "৪", "৫", "৬", "৭", "৮", "৯"];
  return String(num).replace(/[0-9]/g, (digit) => bnDigits[Number(digit)] ?? digit);
}

export const listDesignations = cache(async function listDesignations(options?: {
  includeInactive?: boolean;
}) {
  const query = db
    .select()
    .from(designations)
    .orderBy(
      asc(designations.reportPriority),
      asc(designations.positionOrder),
      asc(designations.createdAt)
    );

  if (!options?.includeInactive) {
    return query.where(eq(designations.isActive, true));
  }

  return query;
});

export async function createNextAssistantDeputyPosition(
  actor: AuthenticatedActor
) {
  return db.transaction(async (tx) => {
    // Fetch all current assistant deputy head positions
    const existing = await tx
      .select()
      .from(designations)
      .where(eq(designations.category, "assistant_deputy_head"))
      .orderBy(asc(designations.positionOrder));

    const maxPosition = existing.reduce(
      (max, d) => Math.max(max, d.positionOrder ?? 0),
      0
    );
    const nextPosition = maxPosition + 1;
    const code = `assistant_deputy_head_${nextPosition}`;
    const nameBn = `সহকারী উপ-প্রধান - ${toBnDigits(nextPosition)}`;

    const [created] = await tx
      .insert(designations)
      .values({
        code,
        nameBn,
        category: "assistant_deputy_head",
        badgeTypeLabel: "হলুদ",
        reportPriority: 2,
        positionOrder: nextPosition,
        isActive: true,
      })
      .returning();

    await recordAuditEvent(tx, {
      action: "designation.created",
      entityType: "designation",
      entityId: created.id,
      actorUserId: actor.id,
      afterState: {
        code: created.code,
        nameBn: created.nameBn,
        positionOrder: created.positionOrder,
        reportPriority: created.reportPriority,
        badgeTypeLabel: created.badgeTypeLabel,
      },
    });

    return created;
  });
}

export async function deleteAssistantDeputyPosition(
  id: string,
  actor: AuthenticatedActor
) {
  return db.transaction(async (tx) => {
    const [target] = await tx
      .select()
      .from(designations)
      .where(eq(designations.id, id));

    if (!target) {
      throw new Error("পদবি পাওয়া যায়নি।");
    }

    if (target.category !== "assistant_deputy_head") {
      throw new Error("শুধুমাত্র সহকারী উপ-প্রধান পদবি মুছে ফেলা যাবে।");
    }

    if ((target.positionOrder ?? 0) <= 2) {
      throw new Error("প্রাথমিক সহকারী উপ-প্রধান পদবি (১ ও ২) মুছে ফেলা যাবে না।");
    }

    // Check if any person is assigned to this designation
    const [assignedPerson] = await tx
      .select({ id: people.id, fullName: people.fullName })
      .from(people)
      .where(eq(people.designationId, id))
      .limit(1);

    if (assignedPerson) {
      throw new Error(
        `এই পদবিতে বর্তমানে কর্মী (${assignedPerson.fullName}) নিযুক্ত আছেন। প্রথমে কর্মীর পদবি পরিবর্তন করুন।`
      );
    }

    await tx.delete(designations).where(eq(designations.id, id));

    await recordAuditEvent(tx, {
      action: "designation.deleted",
      entityType: "designation",
      entityId: id,
      actorUserId: actor.id,
      beforeState: {
        code: target.code,
        nameBn: target.nameBn,
        positionOrder: target.positionOrder,
        category: target.category,
      },
    });

    return target;
  });
}
