"use server";

import { revalidatePath } from "next/cache";
import { getCurrentActor } from "@/server/auth";
import {
  assertAuthenticatedActor,
  assertPermission,
} from "@/server/authorization";
import {
  getCurrentReportEvent,
  updateCurrentReportEvent,
  type CurrentReportEvent,
} from "@/features/reports/services/report-event-service";
import type { ReportEventSettingsInput } from "@/features/reports/schemas/report-export-schema";
import {
  getPrefixMemberCount,
  batchSyncDepartmentBadgePrefix,
} from "../services/batch-prefix-sync-service";

export type ActionResult<T = unknown> =
  | { success: true; data: T }
  | { success: false; error: string };

export async function getSystemSettingsAction(): Promise<
  ActionResult<CurrentReportEvent>
> {
  try {
    const actor = await getCurrentActor();
    const verified = assertAuthenticatedActor(actor);
    assertPermission(verified, "settings:manage");

    const settings = await getCurrentReportEvent(verified);
    return { success: true, data: settings };
  } catch (error) {
    return {
      success: false,
      error:
        error instanceof Error
          ? error.message
          : "সেটিংস লোড করতে ব্যর্থ হয়েছে",
    };
  }
}

export async function updateSystemSettingsAction(
  input: ReportEventSettingsInput
): Promise<ActionResult<CurrentReportEvent>> {
  try {
    const actor = await getCurrentActor();
    const verified = assertAuthenticatedActor(actor);
    assertPermission(verified, "settings:manage");

    const updated = await updateCurrentReportEvent(verified, input);

    revalidatePath("/settings");
    revalidatePath("/reports");
    revalidatePath("/people");
    revalidatePath("/groups");
    revalidatePath("/dashboard");

    return { success: true, data: updated };
  } catch (error) {
    return {
      success: false,
      error:
        error instanceof Error
          ? error.message
          : "সেটিংস আপডেট করতে ব্যর্থ হয়েছে",
    };
  }
}

export async function getPrefixCountAction(
  prefix: string
): Promise<ActionResult<number>> {
  try {
    const actor = await getCurrentActor();
    const verified = assertAuthenticatedActor(actor);
    assertPermission(verified, "settings:manage");

    const count = await getPrefixMemberCount(prefix);
    return { success: true, data: count };
  } catch (error) {
    return {
      success: false,
      error:
        error instanceof Error
          ? error.message
          : "ব্যাজ সংখ্যা যাচাই করতে ব্যর্থ হয়েছে",
    };
  }
}

export async function batchSyncPrefixAction(
  oldPrefix: string,
  newPrefix: string
): Promise<ActionResult<{ scannedCount: number; updatedCount: number }>> {
  try {
    const actor = await getCurrentActor();
    const verified = assertAuthenticatedActor(actor);
    assertPermission(verified, "settings:manage");

    const result = await batchSyncDepartmentBadgePrefix(verified, {
      oldPrefix,
      newPrefix,
    });

    revalidatePath("/settings");
    revalidatePath("/people");
    revalidatePath("/groups");
    revalidatePath("/reports");

    return { success: true, data: result };
  } catch (error) {
    return {
      success: false,
      error:
        error instanceof Error
          ? error.message
          : "ব্যাজ নম্বর ব্যাচ রূপান্তর ব্যর্থ হয়েছে",
    };
  }
}
