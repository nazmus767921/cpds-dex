import { NextRequest, NextResponse } from "next/server";
import { requirePermission, AppAuthError } from "@/server/authorization";
import { getCurrentReportEvent } from "@/features/reports/services/report-event-service";
import { generateCombinedReportExcel } from "@/features/reports/generators/excel-generator";
import {
  createBlankCombinedReportPayload,
  getBlankFormatFilename,
} from "@/features/reports/services/blank-format-service";
import type { CurrentReportEvent } from "@/features/reports/schemas/report-export-schema";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

async function handleFormatXlsxRequest(req: NextRequest) {
  const actor = await requirePermission("reports:export");

  let rawBody: Record<string, unknown> = {};
  if (req.method === "POST") {
    try {
      rawBody = await req.json();
    } catch {
      rawBody = {};
    }
  } else {
    const url = new URL(req.url);
    rawBody = {
      eventName: url.searchParams.get("eventName") || undefined,
      divisionName: url.searchParams.get("divisionName") || undefined,
      reportDate: url.searchParams.get("reportDate") || undefined,
      reportTitle: url.searchParams.get("reportTitle") || undefined,
      reportFooter: url.searchParams.get("reportFooter") || undefined,
    };
  }

  const currentEvent = await getCurrentReportEvent(actor);
  const eventMetadata: CurrentReportEvent = {
    ...currentEvent,
    eventName:
      typeof rawBody.eventName === "string" && rawBody.eventName.trim()
        ? rawBody.eventName.trim()
        : currentEvent.eventName,
    divisionName:
      typeof rawBody.divisionName === "string" && rawBody.divisionName.trim()
        ? rawBody.divisionName.trim()
        : currentEvent.divisionName,
    reportDate:
      typeof rawBody.reportDate === "string" && rawBody.reportDate.trim()
        ? rawBody.reportDate.trim()
        : currentEvent.reportDate,
    reportTitle:
      typeof rawBody.reportTitle === "string" && rawBody.reportTitle.trim()
        ? rawBody.reportTitle.trim()
        : currentEvent.reportTitle,
    reportFooter:
      typeof rawBody.reportFooter === "string"
        ? rawBody.reportFooter.trim()
        : currentEvent.reportFooter,
    footerOnAllPages:
      typeof rawBody.footerOnAllPages === "boolean"
        ? rawBody.footerOnAllPages
        : currentEvent.footerOnAllPages,
  };

  const payload = createBlankCombinedReportPayload(eventMetadata);
  const excelBuffer = await generateCombinedReportExcel(payload, {
    isBlankFormat: true,
  });

  const filename = getBlankFormatFilename(payload.metadata.eventName, "xlsx");
  const encodedFilename = encodeURIComponent(filename);

  return new NextResponse(new Uint8Array(excelBuffer), {
    status: 200,
    headers: {
      "Content-Type":
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="${filename.replace(/[^\x20-\x7E]/g, "_")}"; filename*=UTF-8''${encodedFilename}`,
    },
  });
}

export async function POST(req: NextRequest) {
  try {
    return await handleFormatXlsxRequest(req);
  } catch (error: unknown) {
    const err = error as { message?: string; status?: number };
    if (error instanceof AppAuthError || err?.status === 401 || err?.status === 403) {
      return NextResponse.json(
        { error: err?.message || "অননুমোদিত অ্যাক্সেস" },
        { status: err?.status || 401 }
      );
    }
    console.error("Blank format Excel generation failed:", error);
    return NextResponse.json(
      { error: err?.message || "ব্ল্যাংক ফরম্যাট এক্সেল তৈরিতে সমস্যা হয়েছে" },
      { status: 500 }
    );
  }
}

export async function GET(req: NextRequest) {
  try {
    return await handleFormatXlsxRequest(req);
  } catch (error: unknown) {
    const err = error as { message?: string; status?: number };
    if (error instanceof AppAuthError || err?.status === 401 || err?.status === 403) {
      return NextResponse.json(
        { error: err?.message || "অননুমোদিত অ্যাক্সেস" },
        { status: err?.status || 401 }
      );
    }
    console.error("Blank format Excel generation failed:", error);
    return NextResponse.json(
      { error: err?.message || "ব্ল্যাংক ফরম্যাট এক্সেল তৈরিতে সমস্যা হয়েছে" },
      { status: 500 }
    );
  }
}
