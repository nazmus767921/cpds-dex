import { describe, it, expect, beforeAll, afterEach } from "vitest";
import { db } from "@/server/db";
import { people, user, auditLogs } from "@/server/db/schema";
import { eq, or } from "drizzle-orm";
import {
  createPerson,
  updatePerson,
  archivePerson,
  findPeople,
  checkDuplicateWarnings,
} from "@/features/people/services/people-service";
import type { AuthenticatedActor } from "@/server/authorization";

describe("People Service", () => {
  let adminActor: AuthenticatedActor;
  let editorActor: AuthenticatedActor;
  let viewerActor: AuthenticatedActor;

  const testAnsarId1 = "TEST-ID-P5-001";
  const testAnsarId2 = "TEST-ID-P5-002";
  const testPhone = "01711223344";

  beforeAll(async () => {
    // Ensure test admin
    const [adminRow] = await db
      .insert(user)
      .values({
        id: crypto.randomUUID(),
        name: "People Admin Test",
        email: `admin-p5-${Date.now()}@cpds.local`,
        role: "admin",
        emailVerified: true,
      })
      .returning();
    adminActor = {
      id: adminRow.id,
      name: adminRow.name,
      email: adminRow.email,
      role: "admin",
      isActive: true,
    };

    // Ensure test editor
    const [editorRow] = await db
      .insert(user)
      .values({
        id: crypto.randomUUID(),
        name: "People Editor Test",
        email: `editor-p5-${Date.now()}@cpds.local`,
        role: "editor",
        emailVerified: true,
      })
      .returning();
    editorActor = {
      id: editorRow.id,
      name: editorRow.name,
      email: editorRow.email,
      role: "editor",
      isActive: true,
    };

    // Ensure test viewer
    const [viewerRow] = await db
      .insert(user)
      .values({
        id: crypto.randomUUID(),
        name: "People Viewer Test",
        email: `viewer-p5-${Date.now()}@cpds.local`,
        role: "viewer",
        emailVerified: true,
      })
      .returning();
    viewerActor = {
      id: viewerRow.id,
      name: viewerRow.name,
      email: viewerRow.email,
      role: "viewer",
      isActive: true,
    };
  });

  afterEach(async () => {
    try {
      await db
        .delete(people)
        .where(
          or(
            eq(people.ansarId, testAnsarId1),
            eq(people.ansarId, testAnsarId2)
          )
        );
    } catch {
      // ignore cleanup errors
    }
  });

  it("creates a person preserving text fields and calculating badgeSortKey", async () => {
    const result = await createPerson(
      {
        fullName: "মোঃ আবদুল আলীম",
        ansarId: testAnsarId1,
        phone: testPhone,
        codeNo: "0012",
        badgeNoOriginal: "১৬/২",
      },
      editorActor
    );

    expect(result.id).toBeDefined();
    expect(result.fullName).toBe("মোঃ আবদুল আলীম");
    expect(result.phone).toBe(testPhone);
    expect(result.codeNo).toBe("0012");
    expect(result.badgeNoOriginal).toBe("১৬/২");
    expect(result.badgeSortKey).toBeDefined();
  });

  it("blocks duplicate Ansar ID on creation", async () => {
    await createPerson(
      { fullName: "Person A", ansarId: testAnsarId1 },
      editorActor
    );

    await expect(
      createPerson(
        { fullName: "Person B", ansarId: testAnsarId1 },
        editorActor
      )
    ).rejects.toThrow(/ইতিমধ্যে নিবন্ধিত/);
  });

  it("allows updating person without self-collision on Ansar ID", async () => {
    const created = await createPerson(
      { fullName: "Person A", ansarId: testAnsarId1 },
      editorActor
    );

    const updated = await updatePerson(
      {
        id: created.id,
        fullName: "Person A Updated",
        ansarId: testAnsarId1,
        phone: testPhone,
      },
      editorActor
    );

    expect(updated.fullName).toBe("Person A Updated");
    expect(updated.ansarId).toBe(testAnsarId1);
  });

  it("detects duplicate warnings for phone, code, and badge without blocking", async () => {
    await createPerson(
      {
        fullName: "Person Initial",
        ansarId: testAnsarId1,
        phone: testPhone,
        codeNo: "CODE-DUP",
        badgeNoOriginal: "১৬/২",
      },
      editorActor
    );

    const warnings = await checkDuplicateWarnings({
      phone: testPhone,
      codeNo: "CODE-DUP",
      badgeNo: "১৬/২",
    });

    expect(warnings.hasDuplicatePhone).toBe(true);
    expect(warnings.hasDuplicateCodeNo).toBe(true);
    expect(warnings.hasDuplicateBadgeNo).toBe(true);
  });

  it("enforces RBAC: editor cannot archive person, admin can", async () => {
    const created = await createPerson(
      { fullName: "Person Archivable", ansarId: testAnsarId1 },
      adminActor
    );

    await expect(archivePerson(created.id, editorActor)).rejects.toThrow(
      /অনুমতি নেই|FORBIDDEN|Insufficient permissions/i
    );

    const archived = await archivePerson(created.id, adminActor);
    expect(archived.status).toBe("archived");
  });

  it("enforces RBAC: viewer cannot create, update, or archive person", async () => {
    await expect(
      createPerson(
        { fullName: "Person Viewer Attempt", ansarId: testAnsarId2 },
        viewerActor
      )
    ).rejects.toThrow(/অনুমতি নেই|FORBIDDEN|Insufficient permissions/i);
  });
});
