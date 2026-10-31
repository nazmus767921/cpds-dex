import { NextResponse } from "next/server";
import { checkDatabaseHealth } from "@/server/db";
import { env } from "@/lib/env";

export const dynamic = "force-dynamic";

export async function GET() {
  const dbHealth = await checkDatabaseHealth();

  const status = dbHealth.connected ? "healthy" : "degraded";
  const statusCode = dbHealth.connected ? 200 : 503;

  return NextResponse.json(
    {
      status,
      timestamp: new Date().toISOString(),
      uptimeSeconds: Math.floor(process.uptime()),
      environment: env.NODE_ENV,
      services: {
        database: {
          status: dbHealth.connected ? "connected" : "disconnected",
          latencyMs: dbHealth.latencyMs,
          ...(dbHealth.error ? { error: dbHealth.error } : {}),
        },
      },
    },
    { status: statusCode }
  );
}
