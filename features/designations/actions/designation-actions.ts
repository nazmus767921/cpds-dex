"use server";

import { revalidatePath } from "next/cache";
import { getCurrentActor } from "@/server/auth/current-actor";
import { assertAuthenticatedActor, assertPermission } from "@/server/authorization";
import {
  createNextAssistantDeputyPosition,
  listDesignations,
} from "../services/designation-service";

export async function createNextAssistantDeputyPositionAction() {
  const actor = await getCurrentActor();
  assertAuthenticatedActor(actor);
  assertPermission(actor, "settings:manage");

  const created = await createNextAssistantDeputyPosition(actor);
  revalidatePath("/designations");
  revalidatePath("/people");
  return { success: true, designation: created };
}

export async function getDesignationsAction() {
  const actor = await getCurrentActor();
  assertAuthenticatedActor(actor);
  assertPermission(actor, "people:view");

  const items = await listDesignations();
  return { success: true, items };
}
