import { NextRequest, NextResponse } from "next/server";
import { requirePermission, AppAuthError } from "@/server/authorization";
import { getAllGroupsReportData } from "@/features/reports/services/group-report-service";
import { getCurrentReportEvent } from "@/features/reports/services/report-event-service";
import {
  defaultReportMetadata,
  reportExportSchema,
} from "@/features/reports/schemas/report-export-schema";
import { renderAllGroupsHtml } from "@/features/reports/generators/group-html-template";
import { renderHtmlToPdf } from "@/features/reports/generators/pdf-generator";
import { recordReportRunAndSnapshot } from "@/features/reports/services/snapshot-service";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  try {
    const actor = await requirePermission("reports:export");
    const currentEvent = await getCurrentReportEvent(actor);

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

    const payload = await getAllGroupsReportData(actor, metadataInput);
    const html = renderAllGroupsHtml(payload, payload.metadata);
    const pdfBuffer = await renderHtmlToPdf(html);

    try {
      await recordReportRunAndSnapshot({
        actor,
        reportType: "group_all",
        metadata: payload.metadata || metadataInput,
        rowCount: payload.totalMembers,
        snapshotData: payload,
        exportIdentifier: "all-groups",
        notes: metadataInput.notes || null,
        initialArtifact: {
          format: "pdf",
          buffer: pdfBuffer,
        },
      });
    } catch (snapshotError) {
      console.error("All groups PDF snapshot recording failed:", snapshotError);
    }

    return new NextResponse(new Uint8Array(pdfBuffer), {
      status: 200,
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": 'attachment; filename="all-groups-roster.pdf"',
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
    console.error("All groups PDF generation failed:", error);
    return NextResponse.json(
      { error: err?.message || "সকল গ্রুপের পিডিএফ ফাইল তৈরিতে সমস্যা হয়েছে" },
      { status: 500 }
    );
  }
}
