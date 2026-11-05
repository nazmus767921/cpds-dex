import type { DbClient } from "@/server/db";

export interface AuditEventInput {
  actorUserId?: string | null;
  action: string;
  entityType: string;
  entityId: string;
  beforeState?: Record<string, unknown> | null;
  afterState?: Record<string, unknown> | null;
  metadata?: Record<string, unknown> | null;
  ipAddress?: string | null;
}

type AuditExecutor = Pick<DbClient, "insert">;

/**
 * Desktop build: audit logging is disabled by design (single local operator).
 * Kept as a no-op so service call sites remain unchanged.
 */
export async function recordAuditEvent(
  _executor: AuditExecutor,
  _input: AuditEventInput
): Promise<{ id: string }> {
  return { id: "noop" };
}
