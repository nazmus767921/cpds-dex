import { NextRequest, NextResponse } from "next/server";
import { requirePermission, AppAuthError } from "@/server/authorization";
import { getCombinedReportData } from "@/features/reports/services/combined-report-service";
import { getCurrentReportEvent } from "@/features/reports/services/report-event-service";
import { reportExportSchema } from "@/features/reports/schemas/report-export-schema";
import { generateCombinedReportHtml } from "@/features/reports/generators/combined-html-template";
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

    // Fetch live combined report data
    const payload = await getCombinedReportData(actor, metadataInput);

    // Override metadata with customized user values
    const customizedPayload = {
      ...payload,
      metadata: {
        ...payload.metadata,
        reportTitle: metadataInput.reportTitle,
        eventName: metadataInput.eventName,
        divisionName: metadataInput.divisionName,
        reportDate: metadataInput.reportDate,
        departmentBadgePrefix: metadataInput.departmentBadgePrefix,
        reportFooter: metadataInput.reportFooter,
        footerOnAllPages: metadataInput.footerOnAllPages,
      },
    };

    const html = generateCombinedReportHtml(customizedPayload);
    const pdfBuffer = await renderHtmlToPdf(html);

    // Automatically record report run, immutable snapshot, and persist artifact
    try {
      await recordReportRunAndSnapshot({
        actor,
        reportType: "combined",
        metadata: customizedPayload.metadata,
        rowCount: customizedPayload.rows.length,
        snapshotData: customizedPayload,
        exportIdentifier: "combined",
        notes: metadataInput.notes || null,
        initialArtifact: {
          format: "pdf",
          buffer: pdfBuffer,
        },
      });
    } catch (snapshotError) {
      console.error("Combined PDF snapshot recording failed:", snapshotError);
    }

    return new NextResponse(new Uint8Array(pdfBuffer), {
      status: 200,
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": 'attachment; filename="combined-report.pdf"',
      },
    });
  } catch (error: unknown) {
    const err = error as { message?: string; status?: number };
    if (error instanceof AppAuthError || err?.status === 401 || err?.status === 403) {
      return NextResponse.json(
        { error: err?.message || "অননুমোদিত অ্যাক্সেস" },
        { status: err?.status || 401 }
      );
    }
    console.error("PDF generation failed:", error);
    return NextResponse.json(
      { error: err?.message || "পিডিএফ ফাইল তৈরিতে সমস্যা হয়েছে" },
      { status: 500 }
    );
  }
}
