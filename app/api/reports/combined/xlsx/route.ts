import { NextRequest, NextResponse } from "next/server";
import { requirePermission, AppAuthError } from "@/server/authorization";
import { getCombinedReportData } from "@/features/reports/services/combined-report-service";
import { reportExportSchema } from "@/features/reports/schemas/report-export-schema";
import { generateCombinedReportExcel } from "@/features/reports/generators/excel-generator";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  try {
    await requirePermission("reports:export");

    let rawBody = {};
    try {
      rawBody = await req.json();
    } catch {
      rawBody = {};
    }

    const metadataInput = reportExportSchema.parse(rawBody);

    // Fetch live combined report data
    const payload = await getCombinedReportData();

    // Override metadata with customized user values
    const customizedPayload = {
      ...payload,
      metadata: {
        ...payload.metadata,
        eventName: metadataInput.eventName,
        divisionName: metadataInput.divisionName,
        locationName: metadataInput.locationName,
        reportDate: metadataInput.reportDate,
      },
    };

    const excelBuffer = await generateCombinedReportExcel(customizedPayload);

    return new NextResponse(new Uint8Array(excelBuffer), {
      status: 200,
      headers: {
        "Content-Type":
          "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "Content-Disposition": 'attachment; filename="combined-report.xlsx"',
      },
    });
  } catch (error: any) {
    if (error instanceof AppAuthError || error?.status === 401 || error?.status === 403) {
      return NextResponse.json({ error: error.message }, { status: error.status || 401 });
    }
    console.error("Excel generation failed:", error);
    return NextResponse.json(
      { error: error?.message || "এক্সেল ফাইল তৈরিতে সমস্যা হয়েছে" },
      { status: 500 }
    );
  }
}
