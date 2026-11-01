import { and, desc, eq, ilike, or } from "drizzle-orm";
import { db, type DbClient } from "@/server/db";
import { auditLogs, user } from "@/server/db/schema";
import {
  assertPermission,
  type AuthenticatedActor,
} from "@/server/authorization";

const SENSITIVE_KEY_PATTERN = /password|token|secret|hash/i;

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

export interface AuditLogListItem {
  id: string;
  actorUserId: string | null;
  actorName: string | null;
  actorEmail: string | null;
  action: string;
  entityType: string;
  entityId: string;
  beforeState: unknown;
  afterState: unknown;
  metadata: unknown;
  ipAddress: string | null;
  createdAt: Date;
}

export function sanitizeAuditPayload(value: unknown): unknown {
  if (value === null || value === undefined) {
    return null;
  }
  if (Array.isArray(value)) {
    return value.map((item) => sanitizeAuditPayload(item));
  }
  if (value instanceof Date) {
    return value.toISOString();
  }
  if (typeof value === "object") {
    const output: Record<string, unknown> = {};
    for (const [key, val] of Object.entries(value as Record<string, unknown>)) {
      if (SENSITIVE_KEY_PATTERN.test(key)) {
        output[key] = "[REDACTED]";
      } else {
        output[key] = sanitizeAuditPayload(val);
      }
    }
    return output;
  }
  return value;
}

type AuditExecutor = Pick<DbClient, "insert">;

export async function recordAuditEvent(
  executor: AuditExecutor,
  input: AuditEventInput
): Promise<{ id: string }> {
  const [inserted] = await executor
    .insert(auditLogs)
    .values({
      actorUserId: input.actorUserId ?? null,
      action: input.action,
      entityType: input.entityType,
      entityId: input.entityId,
      beforeState: input.beforeState
        ? (sanitizeAuditPayload(input.beforeState) as Record<string, unknown>)
        : null,
      afterState: input.afterState
        ? (sanitizeAuditPayload(input.afterState) as Record<string, unknown>)
        : null,
      metadata: input.metadata
        ? (sanitizeAuditPayload(input.metadata) as Record<string, unknown>)
        : null,
      ipAddress: input.ipAddress ?? null,
    })
    .returning({ id: auditLogs.id });

  return { id: inserted.id };
}

export interface ListAuditLogsOptions {
  limit?: number;
  offset?: number;
  search?: string | null;
  entityType?: string | null;
  action?: string | null;
}

export async function listAuditLogsForAdmin(
  actor: AuthenticatedActor | null | undefined,
  options?: ListAuditLogsOptions
): Promise<AuditLogListItem[]> {
  assertPermission(actor, "audit:view");

  const limit = Math.min(Math.max(options?.limit ?? 100, 1), 500);
  const offset = Math.max(options?.offset ?? 0, 0);

  const conditions = [];

  if (options?.entityType) {
    conditions.push(eq(auditLogs.entityType, options.entityType.trim()));
  }

  if (options?.action) {
    conditions.push(eq(auditLogs.action, options.action.trim()));
  }

  if (options?.search) {
    const pattern = `%${options.search.trim()}%`;
    conditions.push(
      or(
        ilike(auditLogs.action, pattern),
        ilike(auditLogs.entityType, pattern),
        ilike(auditLogs.entityId, pattern),
        ilike(user.name, pattern),
        ilike(user.email, pattern)
      )
    );
  }

  const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

  const rows = await db
    .select({
      id: auditLogs.id,
      actorUserId: auditLogs.actorUserId,
      actorName: user.name,
      actorEmail: user.email,
      action: auditLogs.action,
      entityType: auditLogs.entityType,
      entityId: auditLogs.entityId,
      beforeState: auditLogs.beforeState,
      afterState: auditLogs.afterState,
      metadata: auditLogs.metadata,
      ipAddress: auditLogs.ipAddress,
      createdAt: auditLogs.createdAt,
    })
    .from(auditLogs)
    .leftJoin(user, eq(auditLogs.actorUserId, user.id))
    .where(whereClause)
    .orderBy(desc(auditLogs.createdAt))
    .limit(limit)
    .offset(offset);

  return rows;
}
