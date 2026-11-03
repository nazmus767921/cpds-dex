import { NextRequest, NextResponse } from "next/server";
import { processCompanionScan } from "@/features/groups/actions/scanner-session-actions";

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ token: string }> }
) {
  const { token } = await params;

  try {
    const body = (await request.json()) as { ansarId?: string };
    const ansarId = body.ansarId ?? "";

    const result = await processCompanionScan(token, ansarId);
    return NextResponse.json(result.body, { status: result.httpStatus });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "স্ক্যান প্রসেস করতে ব্যর্থ হয়েছে।";
    return NextResponse.json(
      { status: "error", message },
      { status: 500 }
    );
  }
}
