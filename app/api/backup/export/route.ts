import { connection, NextResponse } from "next/server";
import { buildContentDisposition } from "@/lib/content-disposition";
import { createDatabaseBackupPayload } from "@/features/settings/services/data-management-service";

export async function GET() {
  await connection();
  const payload = await createDatabaseBackupPayload();
  const datePart = payload.exportedAt.slice(0, 10);
  const filename = `cpds-backup-${datePart}.cpds-backup.json`;
  const body = JSON.stringify(payload, null, 2);

  return new NextResponse(body, {
    status: 200,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Content-Disposition": buildContentDisposition(filename),
    },
  });
}
