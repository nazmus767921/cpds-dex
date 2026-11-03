import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import {
  resolveScannerSessionByTokenAsync,
  markScannerConnectedAsync,
  resumeScannerSessionAsync,
  closeScannerSessionAsync,
} from "@/server/scanner/scanner-session-store";

export const dynamic = "force-dynamic";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ token: string }> }
) {
  const { token } = await params;
  const session = await resolveScannerSessionByTokenAsync(token);

  if (!session) {
    return NextResponse.json(
      { error: "অবৈধ বা মেয়াদোত্তীর্ণ স্ক্যানার সেশন।" },
      { status: 401 }
    );
  }

  return NextResponse.json(
    { session },
    {
      headers: {
        "Cache-Control": "no-store, no-cache, must-revalidate",
      },
    }
  );
}

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ token: string }> }
) {
  const { token } = await params;
  const session = await resolveScannerSessionByTokenAsync(token);

  if (!session) {
    return NextResponse.json(
      { error: "অবৈধ বা মেয়াদোত্তীর্ণ স্ক্যানার সেশন।" },
      { status: 401 }
    );
  }

  try {
    const body = (await request.json()) as {
      action?: "connect" | "resume" | "close";
      reason?: "registered" | "skipped" | "cancelled";
    };

    let updatedSession = session;
    if (body.action === "connect") {
      updatedSession = (await markScannerConnectedAsync(token)) ?? session;
    } else if (body.action === "resume") {
      updatedSession =
        (await resumeScannerSessionAsync(token, body.reason)) ?? session;
    } else if (body.action === "close") {
      updatedSession = (await closeScannerSessionAsync(token)) ?? session;
    }

    return NextResponse.json({ session: updatedSession });
  } catch {
    return NextResponse.json({ session });
  }
}
