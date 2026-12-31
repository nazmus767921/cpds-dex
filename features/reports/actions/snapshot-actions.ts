"use server";

import { revalidatePath } from "next/cache";
import { getCurrentActor } from "@/server/auth";
import { CACHE_TAGS, invalidateCacheTags } from "@/server/cache/tags";
import { assertPermission } from "@/server/authorization";
import {
  recordReportRunAndSnapshot,
  getReportRunById,
  listReportRuns,
  type ReportRunDetail,
  type ReportRunListItem,
} from "../services/snapshot-service";
import { getCombinedReportData } from "../services/combined-report-service";
import {
  getGroupReportData,
  getAllGroupsReportData,
} from "../services/group-report-service";
import {
  createManualSnapshotSchema,
  listReportRunsQuerySchema,
  type CreateManualSnapshotInput,
  type ListReportRunsQuery,
} from "../schemas/snapshot-schemas";

export type ActionResult<T = unknown> =
  | { success: true; data: T }
  | { success: false; error: string };

function handleError(err: unknown): ActionResult<never> {
  if (err instanceof Error) {
    return { success: false, error: err.message };
  }
  return { success: false, error: "অপ্রত্যাশিত ত্রুটি ঘটেছে।" };
}

/**
 * Creates an official milestone snapshot without generating or downloading a file.
 */
export async function createManualReportSnapshotAction(
  input: CreateManualSnapshotInput
): Promise<ActionResult<{ runId: string }>> {
  try {
    const actor = await getCurrentActor();
    if (!actor) {
      return { success: false, error: "লগইন করা আবশ্যক।" };
    }
    assertPermission(actor, "reports:export");

    const validated = createManualSnapshotSchema.parse(input);

    let snapshotData: unknown;
    let rowCount = 0;
    let exportIdentifier = "report";

    if (validated.reportType === "combined") {
      const payload = await getCombinedReportData(actor, validated);
      snapshotData = payload;
      rowCount = payload.rows.length;
      exportIdentifier = "combined";
    } else if (validated.reportType === "group_single") {
      if (!validated.groupId) {
        return { success: false, error: "গ্রুপ আইডি আবশ্যক।" };
      }
      const payload = await getGroupReportData(validated.groupId, actor, validated);
      snapshotData = payload;
      rowCount = payload.rows.length;
      exportIdentifier = payload.exportSlug || "group";
    } else if (validated.reportType === "group_all") {
      const payload = await getAllGroupsReportData(actor, validated);
      snapshotData = payload;
      rowCount = payload.totalMembers;
      exportIdentifier = "all-groups";
    } else {
      return { success: false, error: "অজানা প্রতিবেদন ধরন।" };
    }

    const { runId } = await recordReportRunAndSnapshot({
      actor,
      reportType: validated.reportType,
      groupId: validated.groupId,
      metadata: {
        eventName: validated.eventName,
        divisionName: validated.divisionName,
        reportDate: validated.reportDate,
      },
      rowCount,
      snapshotData,
      exportIdentifier,
      notes: validated.notes,
      initialArtifact: null,
    });

    invalidateCacheTags(CACHE_TAGS.reportRuns, CACHE_TAGS.reports);
    revalidatePath("/reports");
    revalidatePath("/reports/history");
    revalidatePath("/dashboard");

    return { success: true, data: { runId } };
  } catch (err) {
    return handleError(err);
  }
}

/**
 * Lists report history runs with filtering and pagination.
 */
export async function listReportRunsAction(
  query?: Partial<ListReportRunsQuery>
): Promise<ActionResult<{ runs: ReportRunListItem[]; total: number }>> {
  try {
    const actor = await getCurrentActor();
    if (!actor) {
      return { success: false, error: "লগইন করা আবশ্যক।" };
    }
    assertPermission(actor, "reports:view");

    const validatedQuery = listReportRunsQuerySchema.parse(query || {});
    const result = await listReportRuns(validatedQuery, actor);
    return { success: true, data: result };
  } catch (err) {
    return handleError(err);
  }
}

/**
 * Gets historical report run details and snapshot payload.
 */
export async function getReportRunDetailAction(
  runId: string
): Promise<ActionResult<ReportRunDetail>> {
  try {
    const actor = await getCurrentActor();
    if (!actor) {
      return { success: false, error: "লগইন করা আবশ্যক।" };
    }
    assertPermission(actor, "reports:view");

    const detail = await getReportRunById(runId, actor);
    return { success: true, data: detail };
  } catch (err) {
    return handleError(err);
  }
}
