import { cache } from "react";
import { db } from "@/server/db";
import { designations, people } from "@/server/db/schema";
import { and, asc, eq, ne } from "drizzle-orm";
import type { AuthenticatedActor } from "@/server/authorization";
import { recordAuditEvent } from "@/features/audit/services/audit-service";
import {
  formatSingletonConflictErrorBn,
  isSingletonDesignationCategory,
  type DesignationOption,
} from "@/domain/designations/singleton";

function toBnDigits(num: number): string {
  const bnDigits = ["০", "১", "২", "৩", "৪", "৫", "৬", "৭", "৮", "৯"];
  return String(num).replace(/[0-9]/g, (digit) => bnDigits[Number(digit)] ?? digit);
}

type DbExecutor = {
  select: typeof db.select;
};

/**
 * Checks whether a singleton designation (`deputy_head` or `assistant_deputy_head`)
 * is already assigned to another active person. Throws a Bengali conflict error
 * naming the current holder if occupied.
 */
export async function assertSingletonDesignationAvailable(
  executor: DbExecutor,
  designationId: string,
  excludePersonId?: string
): Promise<void> {
  const [des] = await executor
    .select({
      id: designations.id,
      nameBn: designations.nameBn,
      category: designations.category,
    })
    .from(designations)
    .where(eq(designations.id, designationId))
    .limit(1);

  if (!des || !isSingletonDesignationCategory(des.category)) {
    return;
  }

  const conditions = [
    eq(people.designationId, designationId),
    eq(people.status, "active"),
  ];
  if (excludePersonId) {
    conditions.push(ne(people.id, excludePersonId));
  }

  const [holder] = await executor
    .select({ id: people.id, fullName: people.fullName })
    .from(people)
    .where(and(...conditions))
    .limit(1);

  if (holder) {
    throw new Error(formatSingletonConflictErrorBn(des.nameBn, holder.fullName));
  }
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

/**
 * Lists active designations enriched with the current active holder for
 * singleton positions (`deputy_head`, `assistant_deputy_head`).
 */
export const listDesignationsWithHolders = cache(
  async function listDesignationsWithHolders(): Promise<DesignationOption[]> {
    const rows = await db
      .select({
        id: designations.id,
        nameBn: designations.nameBn,
        category: designations.category,
        badgeTypeLabel: designations.badgeTypeLabel,
        positionOrder: designations.positionOrder,
        holderId: people.id,
        holderName: people.fullName,
      })
      .from(designations)
      .leftJoin(
        people,
        and(eq(people.designationId, designations.id), eq(people.status, "active"))
      )
      .where(eq(designations.isActive, true))
      .orderBy(
        asc(designations.reportPriority),
        asc(designations.positionOrder),
        asc(designations.createdAt)
      );

    const byId = new Map<string, DesignationOption>();
    for (const row of rows) {
      if (byId.has(row.id)) continue;
      const isSingleton = isSingletonDesignationCategory(row.category);
      byId.set(row.id, {
        id: row.id,
        nameBn: row.nameBn,
        category: row.category,
        badgeTypeLabel: row.badgeTypeLabel,
        positionOrder: row.positionOrder,
        activeHolderId: isSingleton ? (row.holderId ?? null) : null,
        activeHolderName: isSingleton ? (row.holderName ?? null) : null,
      });
    }

    return Array.from(byId.values());
  }
);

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
