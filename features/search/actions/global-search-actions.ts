"use server";

import { db } from "@/server/db";
import { people } from "@/server/db/schema/people";
import { groups } from "@/server/db/schema/groups";
import { getCurrentActor } from "@/server/auth";
import { assertAuthenticatedActor } from "@/server/authorization";
import { and, asc, eq, ilike, or } from "drizzle-orm";

export interface GlobalSearchPersonResult {
  id: string;
  fullName: string;
  ansarId: string | null;
  badgeNoOriginal: string | null;
  phone: string | null;
}

export interface GlobalSearchGroupResult {
  id: string;
  exportSlugOverride: string | null;
  leaderName: string;
  leaderBadge: string | null;
}

export interface GlobalSearchResult {
  people: GlobalSearchPersonResult[];
  groups: GlobalSearchGroupResult[];
}

export async function globalSearchAction(
  query: string
): Promise<GlobalSearchResult> {
  const actor = await getCurrentActor();
  assertAuthenticatedActor(actor);

  const cleanQuery = query.trim();
  if (!cleanQuery) {
    return { people: [], groups: [] };
  }

  const term = `%${cleanQuery}%`;

  const [matchedPeople, matchedGroups] = await Promise.all([
    db
      .select({
        id: people.id,
        fullName: people.fullName,
        ansarId: people.ansarId,
        badgeNoOriginal: people.badgeNoOriginal,
        phone: people.phone,
      })
      .from(people)
      .where(
        and(
          eq(people.status, "active"),
          or(
            ilike(people.fullName, term),
            ilike(people.ansarId, term),
            ilike(people.badgeNoOriginal, term),
            ilike(people.phone, term)
          )
        )
      )
      .orderBy(asc(people.fullName))
      .limit(8),

    db
      .select({
        id: groups.id,
        exportSlugOverride: groups.exportSlugOverride,
        leaderName: people.fullName,
        leaderBadge: people.badgeNoOriginal,
      })
      .from(groups)
      .innerJoin(people, eq(groups.leaderPersonId, people.id))
      .where(
        and(
          eq(groups.status, "active"),
          or(
            ilike(people.fullName, term),
            ilike(people.badgeNoOriginal, term),
            ilike(groups.exportSlugOverride, term)
          )
        )
      )
      .orderBy(asc(people.fullName))
      .limit(8),
  ]);

  return {
    people: matchedPeople,
    groups: matchedGroups,
  };
}
