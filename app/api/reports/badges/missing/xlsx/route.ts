import { NextRequest, NextResponse } from "next/server";
import { requirePermission, AppAuthError } from "@/server/authorization";
import { db } from "@/server/db";
import { people } from "@/server/db/schema";
import { eq } from "drizzle-orm";
import { computeBadgeAuditStats } from "@/domain/people/badge-audit-service";
import { generateMissingBadgesExcel } from "@/features/reports/generators/missing-badges-excel-generator";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  return handleMissingBadgesExport(req);
}

export async function POST(req: NextRequest) {
  return handleMissingBadgesExport(req);
}

async function handleMissingBadgesExport(req: NextRequest) {
  try {
    await requirePermission("reports:view");

    let prefixParam: string | undefined;

    if (req.method === "POST") {
      try {
        const body = await req.json();
        if (typeof body?.prefix === "string") {
          prefixParam = body.prefix.trim();
        }
      } catch {
        // Fallback to query param
      }
    }

    if (!prefixParam) {
      const { searchParams } = new URL(req.url);
      prefixParam = searchParams.get("prefix") || undefined;
    }

    // Fetch active personnel badges
    const activePeople = await db
      .select({ badgeNoOriginal: people.badgeNoOriginal })
      .from(people)
      .where(eq(people.status, "active"));

    const auditResult = computeBadgeAuditStats(activePeople, prefixParam);
    const excelBuffer = await generateMissingBadgesExcel(auditResult);

    const safePrefix = (auditResult.prefix || "badges").replace(/[^\w\d]/g, "_");
    const filename = `missing-badges-${safePrefix}.xlsx`;
    const encodedFilename = encodeURIComponent(`অনুপস্থিত_ব্যাজ_${auditResult.prefix}.xlsx`);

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
    console.error("Missing badges Excel export failed:", error);
    return NextResponse.json(
      { error: err?.message || "এক্সেল ফাইল তৈরিতে সমস্যা হয়েছে" },
      { status: 500 }
    );
  }
}
