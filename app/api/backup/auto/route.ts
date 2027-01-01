import { timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";
import { closeDatabase } from "@/server/db";
import { writeAutomaticSafetyBackup } from "@/features/settings/services/data-management-service";

function isAuthorizedShutdown(request: Request): boolean {
  if (request.headers.get("x-cpds-shutdown") !== "1") return false;
  const expected = process.env.CPDS_IPC_TOKEN;
  const provided = request.headers.get("x-cpds-token");
  if (!expected || !provided) return false;
  const a = Buffer.from(expected);
  const b = Buffer.from(provided);
  return a.length === b.length && timingSafeEqual(a, b);
}

export async function POST(request: Request) {
  const shouldShutdown = isAuthorizedShutdown(request);
  const skipBackup =
    shouldShutdown && request.headers.get("x-cpds-skip-backup") === "1";

  try {
    const savedPath = skipBackup
      ? null
      : await writeAutomaticSafetyBackup("exit");
    return NextResponse.json({
      ok: true,
      savedPath,
      dbClosed: shouldShutdown,
    });
  } finally {
    if (shouldShutdown) {
      await closeDatabase();
    }
  }
}
