import { db } from "@/server/db";
import { designations } from "@/server/db/schema";
import { asc, eq } from "drizzle-orm";
import type { AuthenticatedActor } from "@/server/authorization";
import { recordAuditEvent } from "@/features/audit/services/audit-service";

function toBnDigits(num: number): string {
  const bnDigits = ["০", "১", "২", "৩", "৪", "৫", "৬", "৭", "৮", "৯"];
  return String(num).replace(/[0-9]/g, (digit) => bnDigits[Number(digit)] ?? digit);
}

export async function listDesignations(options?: {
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
}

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
