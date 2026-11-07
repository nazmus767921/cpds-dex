import { NextRequest, NextResponse } from "next/server";
import { requirePermission, AppAuthError } from "@/server/authorization";
import { getGroupReportData } from "@/features/reports/services/group-report-service";
import { getCurrentReportEvent } from "@/features/reports/services/report-event-service";
import {
  defaultReportMetadata,
  reportExportSchema,
} from "@/features/reports/schemas/report-export-schema";
import { generateSingleGroupExcel } from "@/features/reports/generators/group-excel-generator";
import { recordReportRunAndSnapshot } from "@/features/reports/services/snapshot-service";
import { buildContentDisposition } from "@/lib/content-disposition";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const actor = await requirePermission("reports:export");
    const currentEvent = await getCurrentReportEvent(actor);
    const { id } = await context.params;

    let rawBody = {};
    try {
      rawBody = await req.json();
    } catch {
      rawBody = {};
    }

    const metadataInput = reportExportSchema.parse({
      ...currentEvent,
      ...rawBody,
    });

    const payload = await getGroupReportData(id, actor, metadataInput);
    const excelBuffer = await generateSingleGroupExcel(payload, payload.metadata);

    const filename = `${payload.exportSlug || "group"}.xlsx`;

    try {
      await recordReportRunAndSnapshot({
        actor,
        reportType: "group_single",
        groupId: id,
        metadata: payload.metadata || metadataInput,
        rowCount: payload.rows.length,
        snapshotData: payload,
        exportIdentifier: payload.exportSlug || "group",
        notes: metadataInput.notes || null,
        initialArtifact: {
          format: "xlsx",
          buffer: excelBuffer,
        },
      });
    } catch (snapshotError) {
      console.error("Single group XLSX snapshot recording failed:", snapshotError);
    }

    return new NextResponse(new Uint8Array(excelBuffer), {
      status: 200,
      headers: {
        "Content-Type":
          "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "Content-Disposition": buildContentDisposition(filename),
      },
    });
  } catch (error: unknown) {
    const err = error as { message?: string; status?: number };
    if (
      error instanceof AppAuthError ||
      err?.status === 401 ||
      err?.status === 403
    ) {
      return NextResponse.json(
        { error: err?.message || "অননুমোদিত অ্যাক্সেস" },
        { status: err?.status || 401 }
      );
    }
    console.error("Single group XLSX generation failed:", error);
    return NextResponse.json(
      { error: err?.message || "গ্রুপ এক্সেল ফাইল তৈরিতে সমস্যা হয়েছে" },
      { status: 500 }
    );
  }
}
