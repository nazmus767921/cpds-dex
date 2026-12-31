"use server";

import { revalidatePath } from "next/cache";
import { CACHE_TAGS, invalidateCacheTags } from "@/server/cache/tags";
import { getCurrentActor } from "@/server/auth";
import {
  getCurrentReportEvent,
  updateCurrentReportEvent,
  type CurrentReportEvent,
} from "../services/report-event-service";
import type { ReportEventSettingsInput } from "../schemas/report-export-schema";

export type ActionResult<T = unknown> =
  | { success: true; data: T }
  | { success: false; error: string };

export async function getCurrentReportEventAction(): Promise<
  ActionResult<CurrentReportEvent>
> {
  try {
    const actor = await getCurrentActor();
    const event = await getCurrentReportEvent(actor ?? undefined);
    return { success: true, data: event };
  } catch (error) {
    return {
      success: false,
      error:
        error instanceof Error
          ? error.message
          : "অনুষ্ঠানের তথ্য লোড করতে ব্যর্থ হয়েছে",
    };
  }
}

export async function updateCurrentReportEventAction(
  input: ReportEventSettingsInput
): Promise<ActionResult<CurrentReportEvent>> {
  try {
    const actor = await getCurrentActor();
    if (!actor) {
      return { success: false, error: "লগইন করা আবশ্যক" };
    }

    const updated = await updateCurrentReportEvent(actor, input);
    invalidateCacheTags(CACHE_TAGS.reportEvent, CACHE_TAGS.reports);
    revalidatePath("/reports");
    revalidatePath("/dashboard");
    return { success: true, data: updated };
  } catch (error) {
    return {
      success: false,
      error:
        error instanceof Error
          ? error.message
          : "অনুষ্ঠানের তথ্য সংরক্ষণ করতে ব্যর্থ হয়েছে",
    };
  }
}
