import { NextRequest, NextResponse } from "next/server";
import { requirePermission, AppAuthError } from "@/server/authorization";
import { getLeadershipReportData } from "@/features/reports/services/combined-report-service";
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

    // Fetch live leadership report data (Tiers 1-3 only)
    const payload = await getLeadershipReportData(actor, metadataInput);

    // Override metadata with customized user values
    const customizedPayload = {
      ...payload,
      metadata: {
        ...payload.metadata,
        reportTitle: metadataInput.reportTitle,
        eventName: metadataInput.eventName,
        divisionName: metadataInput.divisionName,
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
        exportIdentifier: "leadership",
        notes: metadataInput.notes || null,
        initialArtifact: {
          format: "xlsx",
          buffer: excelBuffer,
        },
      });
    } catch (snapshotError) {
      console.error("Leadership XLSX snapshot recording failed:", snapshotError);
    }

    const filename = "leadership-report.xlsx";
    const encodedFilename = encodeURIComponent("শীর্ষ_নেতৃত্ব_তালিকা.xlsx");

    return new NextResponse(new Uint8Array(excelBuffer), {
      status: 200,
      headers: {
        "Content-Type":
          "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "Content-Disposition": `attachment; filename="${filename}"; filename*=UTF-8''${encodedFilename}`,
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
    console.error("Leadership Excel generation failed:", error);
    return NextResponse.json(
      { error: err?.message || "এক্সেল ফাইল তৈরিতে সমস্যা হয়েছে" },
      { status: 500 }
    );
  }
}
