"use server";

import { revalidatePath } from "next/cache";
import { AppAuthError, requirePermission } from "@/server/authorization";
import {
  createUserByAdmin,
  setUserActiveStatusByAdmin,
  updateUserRoleByAdmin,
  UserDomainError,
} from "../services/user-service";

export interface ActionResult<T = undefined> {
  ok: boolean;
  data?: T;
  error?: string;
}

function formatActionError(err: unknown): string {
  if (err instanceof AppAuthError || err instanceof UserDomainError) {
    return err.message;
  }
  return "কার্যক্রমটি সম্পন্ন করা যায়নি। অনুগ্রহ করে আবার চেষ্টা করুন।";
}

export async function createUserAction(
  input: unknown
): Promise<ActionResult<{ id: string }>> {
  try {
    const actor = await requirePermission("users:manage");
    const created = await createUserByAdmin(actor, input);
    revalidatePath("/users");
    revalidatePath("/audit-logs");
    return { ok: true, data: { id: created.id } };
  } catch (err) {
    return { ok: false, error: formatActionError(err) };
  }
}

export async function updateUserRoleAction(
  input: unknown
): Promise<ActionResult> {
  try {
    const actor = await requirePermission("users:manage");
    await updateUserRoleByAdmin(actor, input);
    revalidatePath("/users");
    revalidatePath("/audit-logs");
    return { ok: true };
  } catch (err) {
    return { ok: false, error: formatActionError(err) };
  }
}

export async function setUserActiveStatusAction(
  input: unknown
): Promise<ActionResult> {
  try {
    const actor = await requirePermission("users:manage");
    await setUserActiveStatusByAdmin(actor, input);
    revalidatePath("/users");
    revalidatePath("/audit-logs");
    return { ok: true };
  } catch (err) {
    return { ok: false, error: formatActionError(err) };
  }
}
