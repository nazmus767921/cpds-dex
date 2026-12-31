"use server";

import { revalidatePath } from "next/cache";
import { CACHE_TAGS, invalidateCacheTags } from "@/server/cache/tags";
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
import {
  restoreFromBackupJson,
  startNewCycle,
} from "../services/data-management-service";

export type ActionResult<T = unknown> =
  | { success: true; data: T }
  | { success: false; error: string };

function revalidateAllPaths() {
  invalidateCacheTags(
    CACHE_TAGS.people,
    CACHE_TAGS.groups,
    CACHE_TAGS.designations,
    CACHE_TAGS.reportEvent,
    CACHE_TAGS.reports,
    CACHE_TAGS.reportRuns,
    CACHE_TAGS.imports
  );
  revalidatePath("/", "layout");
  revalidatePath("/settings");
  revalidatePath("/reports");
  revalidatePath("/reports/history");
  revalidatePath("/people");
  revalidatePath("/groups");
  revalidatePath("/imports");
  revalidatePath("/designations");
  revalidatePath("/dashboard");
}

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
    revalidateAllPaths();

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

    revalidateAllPaths();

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

export async function restoreDatabaseBackupAction(
  rawJson: string
): Promise<
  ActionResult<{
    restoredPeople: number;
    restoredGroups: number;
    restoredReports: number;
    safetyBackupPath: string | null;
  }>
> {
  try {
    const actor = await getCurrentActor();
    const verified = assertAuthenticatedActor(actor);
    assertPermission(verified, "settings:manage");

    const result = await restoreFromBackupJson(rawJson);
    revalidateAllPaths();
    return { success: true, data: result };
  } catch (error) {
    console.error("Backup restore failed:", error);
    const cause =
      error instanceof Error && "cause" in error ? error.cause : undefined;
    const rawMessage =
      cause instanceof Error
        ? cause.message
        : error instanceof Error
          ? error.message
          : "ব্যাকআপ পুনরুদ্ধার করতে ব্যর্থ হয়েছে";
    const message =
      rawMessage.length > 400 ? `${rawMessage.slice(0, 400)}…` : rawMessage;
    return {
      success: false,
      error: message,
    };
  }
}

export async function startNewCycleAction(): Promise<
  ActionResult<{ safetyBackupPath: string | null }>
> {
  try {
    const actor = await getCurrentActor();
    const verified = assertAuthenticatedActor(actor);
    assertPermission(verified, "settings:manage");

    const result = await startNewCycle();
    revalidateAllPaths();
    return { success: true, data: result };
  } catch (error) {
    return {
      success: false,
      error:
        error instanceof Error
          ? error.message
          : "নতুন সাইকেল শুরু করতে ব্যর্থ হয়েছে",
    };
  }
}
