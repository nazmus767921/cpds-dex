import { eq, and, isNotNull } from "drizzle-orm";
import { db } from "@/server/db";
import { people } from "@/server/db/schema";
import {
  assertPermission,
  type AuthenticatedActor,
} from "@/server/authorization";
import { bnToEnDigits, computeBadgeSortKey } from "@/domain/people/badge-sorter";
import { recordAuditEvent } from "@/features/audit/services/audit-service";

function normalizePrefix(value: string): string {
  return bnToEnDigits(value.trim()).toLowerCase();
}

export async function getPrefixMemberCount(prefix: string): Promise<number> {
  const normalizedPrefix = normalizePrefix(prefix);
  if (!normalizedPrefix) return 0;

  const activeMembers = await db
    .select({ badgeNoOriginal: people.badgeNoOriginal })
    .from(people)
    .where(
      and(
        eq(people.status, "active"),
        isNotNull(people.badgeNoOriginal)
      )
    );

  let count = 0;
  for (const member of activeMembers) {
    if (!member.badgeNoOriginal) continue;
    if (normalizePrefix(member.badgeNoOriginal).startsWith(normalizedPrefix)) {
      count++;
    }
  }

  return count;
}

export async function batchSyncDepartmentBadgePrefix(
  actor: AuthenticatedActor,
  params: { oldPrefix: string; newPrefix: string }
): Promise<{ scannedCount: number; updatedCount: number }> {
  assertPermission(actor, "settings:manage");

  const cleanOld = params.oldPrefix.trim();
  const cleanNew = params.newPrefix.trim();
  const normalizedOld = normalizePrefix(cleanOld);

  if (!cleanOld || !cleanNew || cleanOld === cleanNew) {
    return { scannedCount: 0, updatedCount: 0 };
  }

  return await db.transaction(async (tx) => {
    const activeMembers = await tx
      .select({
        id: people.id,
        badgeNoOriginal: people.badgeNoOriginal,
      })
      .from(people)
      .where(
        and(
          eq(people.status, "active"),
          isNotNull(people.badgeNoOriginal)
        )
      );

    let scannedCount = 0;
    let updatedCount = 0;
    const now = new Date();

    for (const member of activeMembers) {
      if (!member.badgeNoOriginal) {
        continue;
      }

      const trimmedBadge = member.badgeNoOriginal.trim();
      if (!normalizePrefix(trimmedBadge).startsWith(normalizedOld)) {
        continue;
      }

      scannedCount++;

      // Skip rows that already use the exact target prefix string
      if (trimmedBadge.startsWith(cleanNew)) {
        continue;
      }

      const suffix = trimmedBadge.slice(cleanOld.length);
      const newBadge = `${cleanNew}${suffix}`;
      const newSortKey = computeBadgeSortKey(newBadge);

      await tx
        .update(people)
        .set({
          badgeNoOriginal: newBadge,
          badgeSortKey: newSortKey,
          updatedAt: now,
        })
        .where(eq(people.id, member.id));

      updatedCount++;
    }

    await recordAuditEvent(tx, {
      actorUserId: actor.id,
      action: "person.batch_prefix_sync",
      entityType: "settings",
      entityId: "department_badge_prefix",
      beforeState: { prefix: cleanOld },
      afterState: { prefix: cleanNew, count: updatedCount },
    });

    return {
      scannedCount,
      updatedCount,
    };
  });
}
