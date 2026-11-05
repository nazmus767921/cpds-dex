import { NextResponse } from "next/server";
import { writeAutomaticSafetyBackup } from "@/features/settings/services/data-management-service";

export async function POST() {
  const savedPath = await writeAutomaticSafetyBackup("exit");
  return NextResponse.json({ ok: true, savedPath });
}
