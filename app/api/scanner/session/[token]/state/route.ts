import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import {
  getScannerSessionByToken,
  markScannerConnected,
  resumeScannerSession,
  closeScannerSession,
} from "@/server/scanner/scanner-session-store";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ token: string }> }
) {
  const { token } = await params;
  const session = getScannerSessionByToken(token);

  if (!session) {
    return NextResponse.json(
      { error: "অবৈধ বা মেয়াদোত্তীর্ণ স্ক্যানার সেশন।" },
      { status: 401 }
    );
  }

  return NextResponse.json({ session });
}

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ token: string }> }
) {
  const { token } = await params;
  const session = getScannerSessionByToken(token);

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
      updatedSession = markScannerConnected(token) ?? session;
    } else if (body.action === "resume") {
      updatedSession = resumeScannerSession(token, body.reason) ?? session;
    } else if (body.action === "close") {
      updatedSession = closeScannerSession(token) ?? session;
    }

    return NextResponse.json({ session: updatedSession });
  } catch {
    return NextResponse.json({ session });
  }
}
