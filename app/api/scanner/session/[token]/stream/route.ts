import { NextRequest } from "next/server";
import {
  resolveScannerSessionByTokenAsync,
  subscribeScannerSession,
} from "@/server/scanner/scanner-session-store";

export const dynamic = "force-dynamic";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ token: string }> }
) {
  const { token } = await params;
  const initialSession = await resolveScannerSessionByTokenAsync(token);

  if (!initialSession) {
    return new Response(JSON.stringify({ error: "সেশন পাওয়া যায়নি" }), {
      status: 401,
      headers: { "Content-Type": "application/json" },
    });
  }

  const encoder = new TextEncoder();
  let cleanupSubscription: (() => void) | null = null;
  let heartbeatTimer: NodeJS.Timeout | null = null;

  const stream = new ReadableStream({
    start(controller) {
      // 1. Send initial session state immediately
      const initialPayload = `event: state\ndata: ${JSON.stringify(initialSession)}\n\n`;
      controller.enqueue(encoder.encode(initialPayload));

      // 2. Subscribe to real-time events
      cleanupSubscription = subscribeScannerSession(
        initialSession.sessionId,
        (updatedSession) => {
          try {
            const chunk = `event: state\ndata: ${JSON.stringify(updatedSession)}\n\n`;
            controller.enqueue(encoder.encode(chunk));
            if (updatedSession.status === "closed") {
              controller.close();
            }
          } catch {
            // Stream closed by client
          }
        }
      );

      // 3. Heartbeat every 15 seconds to keep connection alive
      heartbeatTimer = setInterval(() => {
        try {
          controller.enqueue(encoder.encode(": heartbeat\n\n"));
        } catch {
          // ignore
        }
      }, 15000);
    },
    cancel() {
      if (cleanupSubscription) {
        cleanupSubscription();
      }
      if (heartbeatTimer) {
        clearInterval(heartbeatTimer);
      }
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream; charset=utf-8",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
      "X-Accel-Buffering": "no",
    },
  });
}
