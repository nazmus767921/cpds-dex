"use server";

import { db } from "@/server/db";
import { people } from "@/server/db/schema/people";
import { groupMemberships, groups } from "@/server/db/schema/groups";
import { getCurrentActor } from "@/server/auth";
import { assertAuthenticatedActor } from "@/server/authorization";
import { and, asc, eq, ilike, or } from "drizzle-orm";
import { alias } from "drizzle-orm/pg-core";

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
  assistantName: string | null;
  assistantBadge: string | null;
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
  const assistantPerson = alias(people, "assistant_person");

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
        assistantName: assistantPerson.fullName,
        assistantBadge: assistantPerson.badgeNoOriginal,
      })
      .from(groups)
      .innerJoin(people, eq(groups.leaderPersonId, people.id))
      .leftJoin(
        groupMemberships,
        and(
          eq(groupMemberships.groupId, groups.id),
          eq(groupMemberships.membershipRole, "assistant_group_leader"),
          eq(groupMemberships.status, "active")
        )
      )
      .leftJoin(
        assistantPerson,
        and(
          eq(groupMemberships.personId, assistantPerson.id),
          eq(assistantPerson.status, "active")
        )
      )
      .where(
        and(
          eq(groups.status, "active"),
          or(
            ilike(people.fullName, term),
            ilike(people.badgeNoOriginal, term),
            ilike(groups.exportSlugOverride, term),
            ilike(assistantPerson.fullName, term),
            ilike(assistantPerson.badgeNoOriginal, term)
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
