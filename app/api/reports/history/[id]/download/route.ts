import { NextRequest, NextResponse } from "next/server";
import { requirePermission, AppAuthError } from "@/server/authorization";
import {
  getReportRunById,
  reproduceReportFromSnapshot,
} from "@/features/reports/services/snapshot-service";
import {
  readReportArtifact,
  type ReportArtifactFormat,
} from "@/server/storage/report-storage";
import { buildContentDisposition } from "@/lib/content-disposition";




export async function GET(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const actor = await requirePermission("reports:export");
    const { id } = await context.params;

    const formatParam = req.nextUrl.searchParams.get("format")?.toLowerCase();
    const format: ReportArtifactFormat =
      formatParam === "xlsx" ? "xlsx" : formatParam === "zip" ? "zip" : "pdf";

    let run;
    try {
      run = await getReportRunById(id, actor);
    } catch {
      return NextResponse.json(
        { error: "প্রতিবেদন রেকর্ড পাওয়া যায়নি।" },
        { status: 404 }
      );
    }

    let defaultFilename = "report";
    let contentType = "application/octet-stream";

    if (run.reportType === "combined") {
      defaultFilename = format === "pdf" ? "combined-report.pdf" : "combined-report.xlsx";
      contentType =
        format === "pdf"
          ? "application/pdf"
          : "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";
    } else if (run.reportType === "group_single") {
      const slug = run.groupExportSlug || run.snapshot?.exportIdentifier || "group";
      defaultFilename = `${slug}.${format}`;
      contentType =
        format === "pdf"
          ? "application/pdf"
          : "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";
    } else if (run.reportType === "group_all") {
      defaultFilename =
        format === "pdf"
          ? "all-groups-report.pdf"
          : format === "xlsx"
          ? "all-groups-report.xlsx"
          : "all-groups-rosters.zip";
      contentType =
        format === "pdf"
          ? "application/pdf"
          : format === "xlsx"
          ? "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
          : "application/zip";
    }

    // Attempt streaming existing file from disk storage first
    const storageKey =
      format === "pdf"
        ? run.pdfStorageKey
        : format === "xlsx"
        ? run.xlsxStorageKey
        : run.zipStorageKey;

    if (storageKey) {
      const diskBuffer = await readReportArtifact(storageKey);
      if (diskBuffer) {
        return new NextResponse(new Uint8Array(diskBuffer), {
          status: 200,
          headers: {
            "Content-Type": contentType,
            "Content-Disposition": buildContentDisposition(defaultFilename),
          },
        });
      }
    }

    // Fall back to on-demand reproduction from snapshot data
    const reproduction = await reproduceReportFromSnapshot(run.id, format, actor);

    return new NextResponse(new Uint8Array(reproduction.buffer), {
      status: 200,
      headers: {
        "Content-Type": reproduction.contentType,
        "Content-Disposition": buildContentDisposition(reproduction.filename),
      },
    });
  } catch (error: unknown) {
    if (error instanceof AppAuthError) {
      return NextResponse.json(
        { error: error.message },
        { status: error.status }
      );
    }
    const err = error as { message?: string; status?: number };
    if (err?.status === 401 || err?.status === 403) {
      return NextResponse.json(
        { error: err?.message || "অননুমোদিত অ্যাক্সেস" },
        { status: err.status }
      );
    }
    console.error("Historical report download failed:", error);
    return NextResponse.json(
      { error: err?.message || "ফাইল ডাউনলোডে সমস্যা হয়েছে" },
      { status: 500 }
    );
  }
}
