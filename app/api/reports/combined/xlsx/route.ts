import { NextRequest, NextResponse } from "next/server";
import { requirePermission, AppAuthError } from "@/server/authorization";
import { getCombinedReportData } from "@/features/reports/services/combined-report-service";
import { reportExportSchema } from "@/features/reports/schemas/report-export-schema";
import { generateCombinedReportExcel } from "@/features/reports/generators/excel-generator";
import { recordReportRunAndSnapshot } from "@/features/reports/services/snapshot-service";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  try {
    const actor = await requirePermission("reports:export");

    let rawBody = {};
    try {
      rawBody = await req.json();
    } catch {
      rawBody = {};
    }

    const metadataInput = reportExportSchema.parse(rawBody);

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
        locationName: metadataInput.locationName,
        reportDate: metadataInput.reportDate,
      },
    };

    const excelBuffer = await generateCombinedReportExcel(customizedPayload);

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
          format: "xlsx",
          buffer: excelBuffer,
        },
      });
    } catch (snapshotError) {
      console.error("Combined XLSX snapshot recording failed:", snapshotError);
    }

    return new NextResponse(new Uint8Array(excelBuffer), {
      status: 200,
      headers: {
        "Content-Type":
          "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "Content-Disposition": 'attachment; filename="combined-report.xlsx"',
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
    console.error("Excel generation failed:", error);
    return NextResponse.json(
      { error: err?.message || "এক্সেল ফাইল তৈরিতে সমস্যা হয়েছে" },
      { status: 500 }
    );
  }
}
