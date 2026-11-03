import { createHmac, randomUUID } from "node:crypto";
import { EventEmitter } from "node:events";
import { env } from "@/lib/env";
import type { AuthenticatedActor } from "@/server/authorization";
import type { Role } from "@/domain/authorization";

export type ScannerSessionStatus =
  | "waiting_for_phone"
  | "active"
  | "paused_for_registration"
  | "closed";

export interface ScannerEvent {
  id: string;
  type:
    | "connected"
    | "scan_added"
    | "scan_not_found"
    | "scan_error"
    | "session_resumed"
    | "session_closed";
  ansarId?: string;
  memberName?: string;
  message: string;
  timestamp: number;
}

export interface ScannerSession {
  sessionId: string;
  groupId: string;
  groupName: string;
  actorId: string;
  actorRole: Role;
  status: ScannerSessionStatus;
  pendingAnsarId: string | null;
  scannedCount: number;
  lastEvent: ScannerEvent | null;
  recentEvents: ScannerEvent[];
  expiresAt: number;
}

interface ScannerTokenPayload {
  sessionId: string;
  groupId: string;
  actorId: string;
  expiresAt: number;
}

declare global {
  // eslint-disable-next-line no-var
  var __cpdsScannerSessions: Map<string, ScannerSession> | undefined;
  // eslint-disable-next-line no-var
  var __cpdsScannerEmitter: EventEmitter | undefined;
}

function getStore(): Map<string, ScannerSession> {
  if (!globalThis.__cpdsScannerSessions) {
    globalThis.__cpdsScannerSessions = new Map<string, ScannerSession>();
  }
  return globalThis.__cpdsScannerSessions;
}

function getEmitter(): EventEmitter {
  if (!globalThis.__cpdsScannerEmitter) {
    globalThis.__cpdsScannerEmitter = new EventEmitter();
    globalThis.__cpdsScannerEmitter.setMaxListeners(100);
  }
  return globalThis.__cpdsScannerEmitter;
}

function signPayload(payloadStr: string): string {
  return createHmac("sha256", env.BETTER_AUTH_SECRET)
    .update(payloadStr)
    .digest("base64url");
}

export function generateScannerToken(payload: ScannerTokenPayload): string {
  const jsonStr = JSON.stringify(payload);
  const dataB64 = Buffer.from(jsonStr).toString("base64url");
  const signature = signPayload(dataB64);
  return `${dataB64}.${signature}`;
}

export function verifyScannerToken(token: string): ScannerTokenPayload | null {
  try {
    const parts = token.split(".");
    if (parts.length !== 2) return null;
    const [dataB64, signature] = parts;
    const expectedSig = signPayload(dataB64);
    if (signature !== expectedSig) return null;

    const jsonStr = Buffer.from(dataB64, "base64url").toString("utf-8");
    const payload = JSON.parse(jsonStr) as ScannerTokenPayload;

    if (!payload.sessionId || !payload.groupId || !payload.actorId || !payload.expiresAt) {
      return null;
    }

    if (Date.now() > payload.expiresAt) {
      return null;
    }

    return payload;
  } catch {
    return null;
  }
}

export function createScannerSession(input: {
  groupId: string;
  groupName: string;
  actor: AuthenticatedActor;
  ttlMs?: number;
}): { session: ScannerSession; token: string } {
  const sessionId = randomUUID();
  const ttlMs = input.ttlMs ?? 2 * 60 * 60 * 1000; // 2 hours
  const expiresAt = Date.now() + ttlMs;

  const session: ScannerSession = {
    sessionId,
    groupId: input.groupId,
    groupName: input.groupName,
    actorId: input.actor.id,
    actorRole: input.actor.role,
    status: "waiting_for_phone",
    pendingAnsarId: null,
    scannedCount: 0,
    lastEvent: null,
    recentEvents: [],
    expiresAt,
  };

  const store = getStore();
  store.set(sessionId, session);

  const token = generateScannerToken({
    sessionId,
    groupId: input.groupId,
    actorId: input.actor.id,
    expiresAt,
  });

  return { session, token };
}

export function getScannerSessionByToken(token: string): ScannerSession | null {
  const payload = verifyScannerToken(token);
  if (!payload) return null;
  const store = getStore();
  const session = store.get(payload.sessionId);
  if (!session) return null;
  if (Date.now() > session.expiresAt) {
    store.delete(payload.sessionId);
    return null;
  }
  return session;
}

export function getScannerSessionById(sessionId: string): ScannerSession | null {
  const store = getStore();
  const session = store.get(sessionId);
  if (!session) return null;
  if (Date.now() > session.expiresAt) {
    store.delete(sessionId);
    return null;
  }
  return session;
}

export function findActiveScannerSessionForGroup(
  groupId: string,
  actorId: string
): { session: ScannerSession; token: string } | null {
  const store = getStore();
  const now = Date.now();
  for (const session of store.values()) {
    if (
      session.groupId === groupId &&
      session.actorId === actorId &&
      session.status !== "closed" &&
      session.expiresAt > now
    ) {
      const token = generateScannerToken({
        sessionId: session.sessionId,
        groupId: session.groupId,
        actorId: session.actorId,
        expiresAt: session.expiresAt,
      });
      return { session, token };
    }
  }
  return null;
}

function broadcastUpdate(session: ScannerSession, event: ScannerEvent) {
  session.lastEvent = event;
  session.recentEvents = [event, ...session.recentEvents.slice(0, 19)];
  getEmitter().emit(`session:${session.sessionId}`, session);
}

export function markScannerConnected(token: string): ScannerSession | null {
  const session = getScannerSessionByToken(token);
  if (!session || session.status === "closed") return null;

  if (session.status === "waiting_for_phone") {
    session.status = "active";
  }

  broadcastUpdate(session, {
    id: randomUUID(),
    type: "connected",
    message: "মোবাইল স্ক্যানার সংযুক্ত হয়েছে",
    timestamp: Date.now(),
  });

  return session;
}

export function recordScannerScanAdded(
  token: string,
  payload: { ansarId: string; memberName: string }
): ScannerSession | null {
  const session = getScannerSessionByToken(token);
  if (!session || session.status === "closed") return null;

  session.scannedCount += 1;
  broadcastUpdate(session, {
    id: randomUUID(),
    type: "scan_added",
    ansarId: payload.ansarId,
    memberName: payload.memberName,
    message: `${payload.memberName} গ্রুপে যুক্ত হয়েছেন`,
    timestamp: Date.now(),
  });

  return session;
}

export function recordScannerScanNotFound(
  token: string,
  ansarId: string
): ScannerSession | null {
  const session = getScannerSessionByToken(token);
  if (!session || session.status === "closed") return null;

  session.status = "paused_for_registration";
  session.pendingAnsarId = ansarId;

  broadcastUpdate(session, {
    id: randomUUID(),
    type: "scan_not_found",
    ansarId,
    message: `আইডি নম্বর ${ansarId} পাওয়া যায়নি। পিসিতে নতুন সদস্য নিবন্ধন চলছে।`,
    timestamp: Date.now(),
  });

  return session;
}

export function recordScannerScanError(
  token: string,
  ansarId: string,
  errorMsg: string
): ScannerSession | null {
  const session = getScannerSessionByToken(token);
  if (!session || session.status === "closed") return null;

  broadcastUpdate(session, {
    id: randomUUID(),
    type: "scan_error",
    ansarId,
    message: errorMsg,
    timestamp: Date.now(),
  });

  return session;
}

export function resumeScannerSession(
  token: string,
  reason: "registered" | "skipped" | "cancelled" = "registered"
): ScannerSession | null {
  const session = getScannerSessionByToken(token);
  if (!session || session.status === "closed") return null;

  const previousPending = session.pendingAnsarId;
  session.status = "active";
  session.pendingAnsarId = null;

  const reasonMessages: Record<typeof reason, string> = {
    registered: "সদস্য নিবন্ধন সম্পন্ন হয়েছে। ক্যামেরা পুনরায় চালু হয়েছে।",
    skipped: "কার্ডটি স্কিপ করা হয়েছে। পরবর্তী কার্ড স্ক্যান করুন।",
    cancelled: "নিবন্ধন বাতিল করা হয়েছে। ক্যামেরা পুনরায় চালু হয়েছে।",
  };

  broadcastUpdate(session, {
    id: randomUUID(),
    type: "session_resumed",
    ansarId: previousPending ?? undefined,
    message: reasonMessages[reason],
    timestamp: Date.now(),
  });

  return session;
}

export function closeScannerSession(token: string): ScannerSession | null {
  const session = getScannerSessionByToken(token);
  if (!session) return null;

  session.status = "closed";
  broadcastUpdate(session, {
    id: randomUUID(),
    type: "session_closed",
    message: "স্ক্যানার সেশন সমাপ্ত হয়েছে",
    timestamp: Date.now(),
  });

  const store = getStore();
  store.delete(session.sessionId);
  return session;
}

export function subscribeScannerSession(
  sessionId: string,
  listener: (session: ScannerSession) => void
): () => void {
  const emitter = getEmitter();
  const eventName = `session:${sessionId}`;
  emitter.on(eventName, listener);
  return () => {
    emitter.off(eventName, listener);
  };
}

export function __resetScannerSessionsForTest(): void {
  getStore().clear();
  getEmitter().removeAllListeners();
}
