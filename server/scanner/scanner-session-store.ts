import { createHmac, randomUUID } from "node:crypto";
import { EventEmitter } from "node:events";
import { env } from "@/lib/env";
import { pool } from "@/server/db";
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

export interface ScannerTokenPayload {
  sessionId: string;
  groupId: string;
  groupName?: string;
  actorId: string;
  actorRole?: Role;
  expiresAt: number;
}

declare global {
  // eslint-disable-next-line no-var
  var __cpdsScannerSessions: Map<string, ScannerSession> | undefined;
  // eslint-disable-next-line no-var
  var __cpdsScannerEmitter: EventEmitter | undefined;
  // eslint-disable-next-line no-var
  var __cpdsScannerTableEnsured: boolean | undefined;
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

async function ensureScannerTable(): Promise<void> {
  if (globalThis.__cpdsScannerTableEnsured || env.NODE_ENV === "test") return;
  try {
    await pool.query(`
      CREATE TABLE IF NOT EXISTS cpds_scanner_sessions (
        session_id TEXT PRIMARY KEY,
        group_id TEXT NOT NULL,
        actor_id TEXT NOT NULL,
        expires_at BIGINT NOT NULL,
        session_data JSONB NOT NULL,
        updated_at BIGINT NOT NULL
      );
    `);
    globalThis.__cpdsScannerTableEnsured = true;
  } catch {
    // Ignore DB errors in environments without DB connectivity
  }
}

async function persistSessionToDb(session: ScannerSession): Promise<void> {
  if (env.NODE_ENV === "test") return;
  try {
    await ensureScannerTable();
    await pool.query(
      `
      INSERT INTO cpds_scanner_sessions (session_id, group_id, actor_id, expires_at, session_data, updated_at)
      VALUES ($1, $2, $3, $4, $5::jsonb, $6)
      ON CONFLICT (session_id)
      DO UPDATE SET
        expires_at = EXCLUDED.expires_at,
        session_data = EXCLUDED.session_data,
        updated_at = EXCLUDED.updated_at;
      `,
      [
        session.sessionId,
        session.groupId,
        session.actorId,
        session.expiresAt,
        JSON.stringify(session),
        Date.now(),
      ]
    );
  } catch {
    // Fallback to in-memory if DB fails
  }
}

async function loadSessionFromDb(sessionId: string): Promise<ScannerSession | null> {
  if (env.NODE_ENV === "test") return null;
  try {
    await ensureScannerTable();
    const res = await pool.query(
      `SELECT session_data FROM cpds_scanner_sessions WHERE session_id = $1 LIMIT 1`,
      [sessionId]
    );
    const row = res.rows[0];
    if (!row || !row.session_data) return null;
    const session = row.session_data as ScannerSession;
    if (Date.now() > session.expiresAt || session.status === "closed") {
      await pool
        .query(`DELETE FROM cpds_scanner_sessions WHERE session_id = $1`, [sessionId])
        .catch(() => {});
      return null;
    }
    getStore().set(session.sessionId, session);
    return session;
  } catch {
    return null;
  }
}

function signPayload(payloadStr: string): string {
  return createHmac("sha256", env.BETTER_AUTH_SECRET)
    .update(payloadStr)
    .digest("base64url");
}

export function normalizeTokenInput(rawToken: string): string {
  try {
    return decodeURIComponent(rawToken.trim());
  } catch {
    return rawToken.trim();
  }
}

export function generateScannerToken(payload: ScannerTokenPayload): string {
  const jsonStr = JSON.stringify(payload);
  const dataB64 = Buffer.from(jsonStr).toString("base64url");
  const signature = signPayload(dataB64);
  return `${dataB64}.${signature}`;
}

export function verifyScannerToken(rawToken: string): ScannerTokenPayload | null {
  try {
    const token = normalizeTokenInput(rawToken);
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

function hydrateOrReconstructFromPayload(payload: ScannerTokenPayload): ScannerSession {
  const existing = getStore().get(payload.sessionId);
  if (existing) return existing;

  const reconstructed: ScannerSession = {
    sessionId: payload.sessionId,
    groupId: payload.groupId,
    groupName: payload.groupName || "আনসার গ্রুপ",
    actorId: payload.actorId,
    actorRole: payload.actorRole || "admin",
    status: "waiting_for_phone",
    pendingAnsarId: null,
    scannedCount: 0,
    lastEvent: null,
    recentEvents: [],
    expiresAt: payload.expiresAt,
  };
  getStore().set(payload.sessionId, reconstructed);
  return reconstructed;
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
  void persistSessionToDb(session);

  const token = generateScannerToken({
    sessionId,
    groupId: input.groupId,
    groupName: input.groupName,
    actorId: input.actor.id,
    actorRole: input.actor.role,
    expiresAt,
  });

  return { session, token };
}

export async function createScannerSessionAsync(input: {
  groupId: string;
  groupName: string;
  actor: AuthenticatedActor;
  ttlMs?: number;
}): Promise<{ session: ScannerSession; token: string }> {
  const created = createScannerSession(input);
  await persistSessionToDb(created.session);
  return created;
}

export function getScannerSessionByToken(token: string): ScannerSession | null {
  const payload = verifyScannerToken(token);
  if (!payload) return null;
  const store = getStore();
  const session = store.get(payload.sessionId);
  if (!session) return null;
  if (Date.now() > session.expiresAt || session.status === "closed") {
    store.delete(payload.sessionId);
    return null;
  }
  return session;
}

/**
 * Async session loader that checks PostgreSQL first so multi-worker / serverless
 * or HMR-recompiled routes always see the latest state across Desktop and Phone.
 */
export async function resolveScannerSessionByTokenAsync(
  token: string
): Promise<ScannerSession | null> {
  const payload = verifyScannerToken(token);
  if (!payload) return null;

  const dbSession = await loadSessionFromDb(payload.sessionId);
  if (dbSession) {
    return dbSession;
  }

  const memSession = getScannerSessionByToken(token);
  if (memSession) {
    return memSession;
  }

  // Self-heal if valid signed token arrived on a cold worker before DB write completed
  if (env.NODE_ENV !== "test") {
    const reconstructed = hydrateOrReconstructFromPayload(payload);
    await persistSessionToDb(reconstructed);
    return reconstructed;
  }

  return null;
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

export async function findActiveScannerSessionForGroupAsync(
  groupId: string,
  actorId: string
): Promise<{ session: ScannerSession; token: string } | null> {
  if (env.NODE_ENV !== "test") {
    try {
      await ensureScannerTable();
      const res = await pool.query(
        `
        SELECT session_data
        FROM cpds_scanner_sessions
        WHERE group_id = $1 AND actor_id = $2 AND expires_at > $3
        ORDER BY updated_at DESC
        LIMIT 1
        `,
        [groupId, actorId, Date.now()]
      );
      const row = res.rows[0];
      if (row?.session_data) {
        const session = row.session_data as ScannerSession;
        if (session.status !== "closed" && session.expiresAt > Date.now()) {
          getStore().set(session.sessionId, session);
          const token = generateScannerToken({
            sessionId: session.sessionId,
            groupId: session.groupId,
            groupName: session.groupName,
            actorId: session.actorId,
            actorRole: session.actorRole,
            expiresAt: session.expiresAt,
          });
          return { session, token };
        }
      }
    } catch {
      // Fallback to in-memory
    }
  }

  return findActiveScannerSessionForGroup(groupId, actorId);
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
        groupName: session.groupName,
        actorId: session.actorId,
        actorRole: session.actorRole,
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
  getStore().set(session.sessionId, session);
  void persistSessionToDb(session);
  getEmitter().emit(`session:${session.sessionId}`, session);
}

export function markScannerConnected(token: string): ScannerSession | null {
  const payload = verifyScannerToken(token);
  if (!payload) return null;
  const session =
    getScannerSessionByToken(token) ??
    (env.NODE_ENV !== "test" ? hydrateOrReconstructFromPayload(payload) : null);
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

export async function markScannerConnectedAsync(
  token: string
): Promise<ScannerSession | null> {
  const session = await resolveScannerSessionByTokenAsync(token);
  if (!session || session.status === "closed") return null;
  if (session.status === "waiting_for_phone") {
    session.status = "active";
  }
  const event: ScannerEvent = {
    id: randomUUID(),
    type: "connected",
    message: "মোবাইল স্ক্যানার সংযুক্ত হয়েছে",
    timestamp: Date.now(),
  };
  session.lastEvent = event;
  session.recentEvents = [event, ...session.recentEvents.slice(0, 19)];
  getStore().set(session.sessionId, session);
  await persistSessionToDb(session);
  getEmitter().emit(`session:${session.sessionId}`, session);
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

export async function recordScannerScanAddedAsync(
  token: string,
  payload: { ansarId: string; memberName: string }
): Promise<ScannerSession | null> {
  const session = await resolveScannerSessionByTokenAsync(token);
  if (!session || session.status === "closed") return null;

  session.scannedCount += 1;
  session.status = "active";
  session.pendingAnsarId = null;

  const event: ScannerEvent = {
    id: randomUUID(),
    type: "scan_added",
    ansarId: payload.ansarId,
    memberName: payload.memberName,
    message: `${payload.memberName} গ্রুপে যুক্ত হয়েছেন`,
    timestamp: Date.now(),
  };
  session.lastEvent = event;
  session.recentEvents = [event, ...session.recentEvents.slice(0, 19)];
  getStore().set(session.sessionId, session);
  await persistSessionToDb(session);
  getEmitter().emit(`session:${session.sessionId}`, session);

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

export async function recordScannerScanNotFoundAsync(
  token: string,
  ansarId: string
): Promise<ScannerSession | null> {
  const session = await resolveScannerSessionByTokenAsync(token);
  if (!session || session.status === "closed") return null;

  session.status = "paused_for_registration";
  session.pendingAnsarId = ansarId;

  const event: ScannerEvent = {
    id: randomUUID(),
    type: "scan_not_found",
    ansarId,
    message: `আইডি নম্বর ${ansarId} পাওয়া যায়নি। পিসিতে নতুন সদস্য নিবন্ধন চলছে।`,
    timestamp: Date.now(),
  };
  session.lastEvent = event;
  session.recentEvents = [event, ...session.recentEvents.slice(0, 19)];
  getStore().set(session.sessionId, session);
  await persistSessionToDb(session);
  getEmitter().emit(`session:${session.sessionId}`, session);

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

export async function recordScannerScanErrorAsync(
  token: string,
  ansarId: string,
  errorMsg: string
): Promise<ScannerSession | null> {
  const session = await resolveScannerSessionByTokenAsync(token);
  if (!session || session.status === "closed") return null;

  const event: ScannerEvent = {
    id: randomUUID(),
    type: "scan_error",
    ansarId,
    message: errorMsg,
    timestamp: Date.now(),
  };
  session.lastEvent = event;
  session.recentEvents = [event, ...session.recentEvents.slice(0, 19)];
  getStore().set(session.sessionId, session);
  await persistSessionToDb(session);
  getEmitter().emit(`session:${session.sessionId}`, session);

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

export async function resumeScannerSessionAsync(
  token: string,
  reason: "registered" | "skipped" | "cancelled" = "registered"
): Promise<ScannerSession | null> {
  const session = await resolveScannerSessionByTokenAsync(token);
  if (!session || session.status === "closed") return null;

  const previousPending = session.pendingAnsarId;
  session.status = "active";
  session.pendingAnsarId = null;
  if (reason === "registered") {
    session.scannedCount += 1;
  }

  const reasonMessages: Record<typeof reason, string> = {
    registered: "সদস্য নিবন্ধন সম্পন্ন হয়েছে। ক্যামেরা পুনরায় চালু হয়েছে।",
    skipped: "কার্ডটি স্কিপ করা হয়েছে। পরবর্তী কার্ড স্ক্যান করুন।",
    cancelled: "নিবন্ধন বাতিল করা হয়েছে। ক্যামেরা পুনরায় চালু হয়েছে।",
  };

  const event: ScannerEvent = {
    id: randomUUID(),
    type: "session_resumed",
    ansarId: previousPending ?? undefined,
    message: reasonMessages[reason],
    timestamp: Date.now(),
  };
  session.lastEvent = event;
  session.recentEvents = [event, ...session.recentEvents.slice(0, 19)];
  getStore().set(session.sessionId, session);
  await persistSessionToDb(session);
  getEmitter().emit(`session:${session.sessionId}`, session);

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
  if (env.NODE_ENV !== "test") {
    void pool
      .query(`DELETE FROM cpds_scanner_sessions WHERE session_id = $1`, [
        session.sessionId,
      ])
      .catch(() => {});
  }
  return session;
}

export async function closeScannerSessionAsync(
  token: string
): Promise<ScannerSession | null> {
  const session = await resolveScannerSessionByTokenAsync(token);
  if (!session) return null;

  session.status = "closed";
  const event: ScannerEvent = {
    id: randomUUID(),
    type: "session_closed",
    message: "স্ক্যানার সেশন সমাপ্ত হয়েছে",
    timestamp: Date.now(),
  };
  session.lastEvent = event;
  getEmitter().emit(`session:${session.sessionId}`, session);
  getStore().delete(session.sessionId);

  if (env.NODE_ENV !== "test") {
    await pool
      .query(`DELETE FROM cpds_scanner_sessions WHERE session_id = $1`, [
        session.sessionId,
      ])
      .catch(() => {});
  }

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
