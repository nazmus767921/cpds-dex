"use server";

import { revalidatePath } from "next/cache";
import { CACHE_TAGS, invalidateCacheTags } from "@/server/cache/tags";
import { getCurrentActor } from "@/server/auth";
import {
  assertAuthenticatedActor,
  assertPermission,
} from "@/server/authorization";
import {
  archivePerson,
  bulkArchivePeople,
  bulkAssignPeopleBadges,
  bulkClearPeopleBadges,
  checkDuplicateWarnings,
  createPerson,
  findPeople,
  getPeopleFilterCounts,
  getPersonById,
  restorePerson,
  updatePerson,
} from "../services/people-service";
import {
  exportPeopleCsv,
  type ExportPeopleCsvParams,
} from "../services/people-export-service";
import { z } from "zod";
import { getActiveGroupsSummary } from "@/features/groups/services/group-service";
import {
  createPersonSchema,
  peopleQuerySchema,
  updatePersonSchema,
  type CreatePersonInput,
  type PeopleQueryParams,
  type UpdatePersonInput,
} from "../schemas/people-schemas";

export async function createPersonAction(input: CreatePersonInput) {
  const actor = await getCurrentActor();
  const verifiedActor = assertAuthenticatedActor(actor);
  assertPermission(verifiedActor, "people:create");

  const validated = createPersonSchema.parse(input);
  const created = await createPerson(validated, verifiedActor);

  invalidateCacheTags(CACHE_TAGS.people, CACHE_TAGS.groups, CACHE_TAGS.reports);
  revalidatePath("/people");
  revalidatePath("/groups");
  return { success: true, person: created };
}

export async function updatePersonAction(input: UpdatePersonInput) {
  const actor = await getCurrentActor();
  const verifiedActor = assertAuthenticatedActor(actor);
  assertPermission(verifiedActor, "people:update");

  const validated = updatePersonSchema.parse(input);
  const updated = await updatePerson(validated, verifiedActor);

  invalidateCacheTags(CACHE_TAGS.people, CACHE_TAGS.groups, CACHE_TAGS.reports);
  revalidatePath("/people");
  revalidatePath("/groups");
  return { success: true, person: updated };
}

export async function archivePersonAction(id: string) {
  const actor = await getCurrentActor();
  const verifiedActor = assertAuthenticatedActor(actor);
  assertPermission(verifiedActor, "people:archive");

  const archived = await archivePerson(id, verifiedActor);

  invalidateCacheTags(CACHE_TAGS.people, CACHE_TAGS.groups, CACHE_TAGS.reports);
  revalidatePath("/people");
  revalidatePath("/groups");
  return { success: true, person: archived };
}

export async function restorePersonAction(id: string) {
  const actor = await getCurrentActor();
  const verifiedActor = assertAuthenticatedActor(actor);
  assertPermission(verifiedActor, "people:archive");

  const restored = await restorePerson(id, verifiedActor);

  invalidateCacheTags(CACHE_TAGS.people, CACHE_TAGS.groups, CACHE_TAGS.reports);
  revalidatePath("/people");
  revalidatePath("/groups");
  return { success: true, person: restored };
}

export async function bulkArchivePeopleAction(ids: string[]) {
  const actor = await getCurrentActor();
  const verifiedActor = assertAuthenticatedActor(actor);
  assertPermission(verifiedActor, "people:archive");

  const result = await bulkArchivePeople(ids, verifiedActor);

  invalidateCacheTags(CACHE_TAGS.people, CACHE_TAGS.groups, CACHE_TAGS.reports);
  revalidatePath("/people");
  revalidatePath("/groups");
  return { success: true, count: result.count };
}

export async function bulkClearPeopleBadgesAction(ids: string[]) {
  const actor = await getCurrentActor();
  const verifiedActor = assertAuthenticatedActor(actor);
  assertPermission(verifiedActor, "people:update");

  const result = await bulkClearPeopleBadges(ids, verifiedActor);

  invalidateCacheTags(CACHE_TAGS.people, CACHE_TAGS.groups, CACHE_TAGS.reports);
  revalidatePath("/people");
  revalidatePath("/groups");
  revalidatePath("/reports");
  return { success: true, count: result.count };
}

const bulkAssignPeopleBadgesSchema = z.object({
  assignments: z
    .array(
      z.object({
        personId: z.string().min(1),
        badgeNo: z.string().trim().min(1, "ব্যাজ নম্বর খালি হতে পারে না।"),
      })
    )
    .min(1, "কমপক্ষে একজন আনসার নির্বাচন করুন।"),
});

export async function bulkAssignPeopleBadgesAction(rawInput: {
  assignments: Array<{ personId: string; badgeNo: string }>;
}): Promise<
  | { success: true; data: { count: number } }
  | { success: false; error: string }
> {
  try {
    const actor = await getCurrentActor();
    const verifiedActor = assertAuthenticatedActor(actor);
    assertPermission(verifiedActor, "people:update");

    const parsed = bulkAssignPeopleBadgesSchema.safeParse(rawInput);
    if (!parsed.success) {
      return {
        success: false,
        error: parsed.error.issues[0]?.message ?? "অবৈধ ইনপুট।",
      };
    }

    const result = await bulkAssignPeopleBadges(
      parsed.data.assignments,
      verifiedActor
    );

    invalidateCacheTags(CACHE_TAGS.people, CACHE_TAGS.groups, CACHE_TAGS.reports);
    revalidatePath("/dashboard");
    revalidatePath("/people");
    revalidatePath("/groups");
    revalidatePath("/reports");
    revalidatePath("/issues");
    return { success: true, data: { count: result.count } };
  } catch (err: unknown) {
    return {
      success: false,
      error:
        err instanceof Error
          ? err.message
          : "ব্যাজ নম্বর সংরক্ষণ করতে সমস্যা হয়েছে।",
    };
  }
}

export async function getPersonAction(id: string) {
  const actor = await getCurrentActor();
  const verifiedActor = assertAuthenticatedActor(actor);
  assertPermission(verifiedActor, "people:view");

  const person = await getPersonById(id);
  return person;
}

export async function getActiveGroupsAction() {
  const actor = await getCurrentActor();
  const verifiedActor = assertAuthenticatedActor(actor);
  assertPermission(verifiedActor, "people:view");

  return await getActiveGroupsSummary();
}

export async function getDuplicateWarningsAction(input: {
  phone?: string | null;
  codeNo?: string | null;
  badgeNo?: string | null;
  ansarId?: string | null;
  excludePersonId?: string;
}) {
  const actor = await getCurrentActor();
  assertAuthenticatedActor(actor);

  return checkDuplicateWarnings(input);
}

export async function getPeopleAction(params: PeopleQueryParams) {
  const actor = await getCurrentActor();
  const verifiedActor = assertAuthenticatedActor(actor);
  assertPermission(verifiedActor, "people:view");

  const validated = peopleQuerySchema.parse(params);
  const [result, filterCounts] = await Promise.all([
    findPeople(validated),
    getPeopleFilterCounts(),
  ]);
  return {
    ...result,
    filterCounts,
  };
}

export async function exportPeopleCsvAction(params: ExportPeopleCsvParams) {
  const actor = await getCurrentActor();
  const verifiedActor = assertAuthenticatedActor(actor);
  assertPermission(verifiedActor, "people:view");

  try {
    const csv = await exportPeopleCsv(params);
    return { success: true, csv };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : "CSV রপ্তানি করতে ব্যর্থ হয়েছে",
    };
  }
}
