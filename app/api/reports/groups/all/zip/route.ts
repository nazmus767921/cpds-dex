import { NextRequest, NextResponse } from "next/server";
import { requirePermission, AppAuthError } from "@/server/authorization";
import { getAllGroupsReportData } from "@/features/reports/services/group-report-service";
import { getCurrentReportEvent } from "@/features/reports/services/report-event-service";
import {
  defaultReportMetadata,
  reportExportSchema,
} from "@/features/reports/schemas/report-export-schema";
import { renderSingleGroupHtml } from "@/features/reports/generators/group-html-template";
import { renderHtmlToPdf } from "@/features/reports/generators/pdf-generator";
import { createZipArchive } from "@/features/reports/generators/zip-generator";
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

    const files: Array<{ filename: string; content: Buffer }> = [];

    // Render individual PDFs for each group
    for (const group of payload.groups) {
      const html = renderSingleGroupHtml(group, payload.metadata);
      const pdfBuffer = await renderHtmlToPdf(html);
      const filename = `${group.exportSlug || `group-${group.groupId}`}.pdf`;
      files.push({ filename, content: pdfBuffer });
    }

    const zipBuffer = await createZipArchive(files);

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
          format: "zip",
          buffer: zipBuffer,
        },
      });
    } catch (snapshotError) {
      console.error("All groups ZIP snapshot recording failed:", snapshotError);
    }

    return new NextResponse(new Uint8Array(zipBuffer), {
      status: 200,
      headers: {
        "Content-Type": "application/zip",
        "Content-Disposition": 'attachment; filename="all-groups-pdf.zip"',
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
    console.error("All groups ZIP generation failed:", error);
    return NextResponse.json(
      { error: err?.message || "সকল গ্রুপের জিপ ফাইল তৈরিতে সমস্যা হয়েছে" },
      { status: 500 }
    );
  }
}
