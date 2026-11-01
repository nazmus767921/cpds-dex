"use server";

import { revalidatePath } from "next/cache";
import { getCurrentActor } from "@/server/auth";
import {
  assertAuthenticatedActor,
  assertPermission,
} from "@/server/authorization";
import {
  archivePerson,
  checkDuplicateWarnings,
  createPerson,
  findPeople,
  restorePerson,
  updatePerson,
} from "../services/people-service";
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

  revalidatePath("/people");
  revalidatePath("/groups");
  return { success: true, person: updated };
}

export async function archivePersonAction(id: string) {
  const actor = await getCurrentActor();
  const verifiedActor = assertAuthenticatedActor(actor);
  assertPermission(verifiedActor, "people:archive");

  const archived = await archivePerson(id, verifiedActor);

  revalidatePath("/people");
  revalidatePath("/groups");
  return { success: true, person: archived };
}

export async function restorePersonAction(id: string) {
  const actor = await getCurrentActor();
  const verifiedActor = assertAuthenticatedActor(actor);
  assertPermission(verifiedActor, "people:archive");

  const restored = await restorePerson(id, verifiedActor);

  revalidatePath("/people");
  revalidatePath("/groups");
  return { success: true, person: restored };
}

export async function getDuplicateWarningsAction(input: {
  phone?: string | null;
  codeNo?: string | null;
  badgeNo?: string | null;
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
  return findPeople(validated);
}
