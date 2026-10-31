import { describe, expect, it, vi } from "vitest";
import {
  sanitizeAuditPayload,
  recordAuditEvent,
  listAuditLogsForAdmin,
} from "@/features/audit/services/audit-service";
import { AppAuthError } from "@/server/authorization";

describe("Audit Event Service", () => {
  it("recursively redacts sensitive fields in nested objects and arrays", () => {
    const raw = {
      email: "admin@example.com",
      password: "plain-password",
      nested: {
        sessionToken: "tok_123",
        refreshToken: "ref_456",
        passwordHash: "scrypt$123",
        safeField: "kept",
      },
      items: [{ secretKey: "sec", label: "ok" }],
    };

    const sanitized = sanitizeAuditPayload(raw) as Record<string, unknown>;
    expect(sanitized.email).toBe("admin@example.com");
    expect(sanitized.password).toBe("[REDACTED]");
    expect((sanitized.nested as Record<string, unknown>).sessionToken).toBe(
      "[REDACTED]"
    );
    expect((sanitized.nested as Record<string, unknown>).refreshToken).toBe(
      "[REDACTED]"
    );
    expect((sanitized.nested as Record<string, unknown>).passwordHash).toBe(
      "[REDACTED]"
    );
    expect((sanitized.nested as Record<string, unknown>).safeField).toBe("kept");
    expect(
      ((sanitized.items as Array<Record<string, unknown>>)[0]).secretKey
    ).toBe("[REDACTED]");
  });

  it("inserts sanitized payload via executor in recordAuditEvent", async () => {
    const returningMock = vi.fn().mockResolvedValue([{ id: "aud-1" }]);
    const valuesMock = vi.fn().mockReturnValue({ returning: returningMock });
    const insertMock = vi.fn().mockReturnValue({ values: valuesMock });

    const res = await recordAuditEvent(
      { insert: insertMock } as never,
      {
        actorUserId: "u1",
        action: "user.created",
        entityType: "user",
        entityId: "u2",
        afterState: { email: "new@example.com", password: "secret" },
      }
    );

    expect(res.id).toBe("aud-1");
    expect(valuesMock).toHaveBeenCalledWith(
      expect.objectContaining({
        actorUserId: "u1",
        action: "user.created",
        entityType: "user",
        entityId: "u2",
        afterState: { email: "new@example.com", password: "[REDACTED]" },
      })
    );
  });

  it("blocks non-admin actors from reading audit logs", async () => {
    await expect(
      listAuditLogsForAdmin({
        id: "u2",
        name: "Editor",
        email: "e@example.com",
        role: "editor",
        isActive: true,
      })
    ).rejects.toThrowError(AppAuthError);
  });
});
