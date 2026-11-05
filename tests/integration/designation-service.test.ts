import { describe, it, expect, beforeAll, afterEach } from "vitest";
import { db } from "@/server/db";
import { designations, people, user } from "@/server/db/schema";
import {
  listDesignations,
  createNextAssistantDeputyPosition,
  deleteAssistantDeputyPosition,
} from "@/features/designations/services/designation-service";
import { eq } from "drizzle-orm";
import type { AuthenticatedActor } from "@/server/authorization";

describe("Designation Service", () => {
  let adminActor: AuthenticatedActor;

  beforeAll(async () => {
    const [existingAdmin] = await db
      .select()
      .from(user)
      .where(eq(user.role, "admin"))
      .limit(1);

    if (existingAdmin) {
      adminActor = {
        id: existingAdmin.id,
        email: existingAdmin.email,
        name: existingAdmin.name,
        role: "admin",
        isActive: existingAdmin.isActive,
      };
    } else {
      const [created] = await db
        .insert(user)
        .values({
          id: crypto.randomUUID(),
          name: "Test Admin",
          email: `admin-test-${Date.now()}@cpds.local`,
          role: "admin",
          emailVerified: true,
        })
        .returning();
      adminActor = {
        id: created.id,
        email: created.email,
        name: created.name,
        role: "admin",
        isActive: created.isActive,
      };
    }
  });

  afterEach(async () => {
    try {
      await db
        .delete(designations)
        .where(eq(designations.code, "assistant_deputy_head_3"));
    } catch {
      // ignore cleanup if not created
    }
  });

  it("lists all default active designations in report priority order", async () => {
    const list = await listDesignations();
    expect(list.length).toBeGreaterThanOrEqual(5);
    expect(list[0].code).toBe("deputy_head");
    expect(list[0].badgeTypeLabel).toBe("সবুজ");
    expect(list[1].code).toBe("assistant_deputy_head_1");
    expect(list[1].badgeTypeLabel).toBe("হলুদ");
    expect(list[2].code).toBe("assistant_deputy_head_2");
    expect(list[2].badgeTypeLabel).toBe("হলুদ");
  });

  it("dynamically creates the next sequential assistant deputy head position (position 3)", async () => {
    const created = await createNextAssistantDeputyPosition(adminActor);

    expect(created.code).toBe("assistant_deputy_head_3");
    expect(created.nameBn).toBe("সহকারী উপ-প্রধান - ৩");
    expect(created.positionOrder).toBe(3);
    expect(created.reportPriority).toBe(2);
    expect(created.badgeTypeLabel).toBe("হলুদ");
    expect(created.category).toBe("assistant_deputy_head");
  });

  it("deletes an additional assistant deputy position (position 3)", async () => {
    const created = await createNextAssistantDeputyPosition(adminActor);
    const deleted = await deleteAssistantDeputyPosition(created.id, adminActor);
    expect(deleted.id).toBe(created.id);

    const check = await db
      .select()
      .from(designations)
      .where(eq(designations.id, created.id));
    expect(check.length).toBe(0);
  });

  it("prevents deleting primary assistant deputy positions (position 1 or 2)", async () => {
    const [primary] = await db
      .select()
      .from(designations)
      .where(eq(designations.code, "assistant_deputy_head_1"));
    expect(primary).toBeDefined();

    await expect(
      deleteAssistantDeputyPosition(primary.id, adminActor)
    ).rejects.toThrow("প্রাথমিক সহকারী উপ-প্রধান পদবি (১ ও ২) মুছে ফেলা যাবে না।");
  });

  it("prevents deleting additional assistant deputy position if assigned to a person", async () => {
    const created = await createNextAssistantDeputyPosition(adminActor);

    // Create a person assigned to this designation
    const [person] = await db
      .insert(people)
      .values({
        id: crypto.randomUUID(),
        fullName: "টেস্ট সহকারী উপ-প্রধান",
        designationId: created.id,
        status: "active",
      })
      .returning();

    try {
      await expect(
        deleteAssistantDeputyPosition(created.id, adminActor)
      ).rejects.toThrow("এই পদবিতে বর্তমানে কর্মী (টেস্ট সহকারী উপ-প্রধান) নিযুক্ত আছেন।");
    } finally {
      await db.delete(people).where(eq(people.id, person.id));
      await db.delete(designations).where(eq(designations.id, created.id));
    }
  });
});
