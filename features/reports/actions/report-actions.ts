"use server";

import { getCurrentActor } from "@/server/auth";
import { assertPermission } from "@/server/authorization";
import {
  getCombinedReportData,
  type CombinedReportQueryOptions,
} from "../services/combined-report-service";
import type { CombinedReportPayload } from "@/domain/reports/types";

export type ActionResult<T = unknown> =
  | { success: true; data: T }
  | { success: false; error: string };

function handleError(err: unknown): ActionResult<never> {
  if (err instanceof Error) {
    return { success: false, error: err.message };
  }
  return { success: false, error: "প্রতিবেদন তথ্য লোড করতে সমস্যা হয়েছে।" };
}

/**
 * Server Action to load combined report preview and readiness data.
 * Accessible to Admin, Editor, and Viewer roles.
 */
export async function getCombinedReportPreviewAction(
  options?: CombinedReportQueryOptions
): Promise<ActionResult<CombinedReportPayload>> {
  try {
    const actor = await getCurrentActor();
    if (!actor) {
      return { success: false, error: "লগইন করা আবশ্যক।" };
    }
    assertPermission(actor, "reports:view");

    const payload = await getCombinedReportData(actor, options);
    return { success: true, data: payload };
  } catch (err) {
    return handleError(err);
  }
}
