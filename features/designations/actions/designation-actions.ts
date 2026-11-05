"use server";

import { revalidatePath } from "next/cache";
import { getCurrentActor } from "@/server/auth";
import { assertAuthenticatedActor, assertPermission } from "@/server/authorization";
import {
  createNextAssistantDeputyPosition,
  deleteAssistantDeputyPosition,
  listDesignations,
} from "../services/designation-service";

export async function createNextAssistantDeputyPositionAction() {
  const actor = await getCurrentActor();
  const verifiedActor = assertAuthenticatedActor(actor);
  assertPermission(verifiedActor, "settings:manage");

  const created = await createNextAssistantDeputyPosition(verifiedActor);
  revalidatePath("/designations");
  revalidatePath("/people");
  return { success: true, designation: created };
}

export async function deleteAssistantDeputyPositionAction(id: string) {
  const actor = await getCurrentActor();
  const verifiedActor = assertAuthenticatedActor(actor);
  assertPermission(verifiedActor, "settings:manage");

  const deleted = await deleteAssistantDeputyPosition(id, verifiedActor);
  revalidatePath("/designations");
  revalidatePath("/people");
  return { success: true, designation: deleted };
}

export async function getDesignationsAction() {
  const actor = await getCurrentActor();
  const verifiedActor = assertAuthenticatedActor(actor);
  assertPermission(verifiedActor, "people:view");

  const items = await listDesignations();
  return { success: true, items };
}
