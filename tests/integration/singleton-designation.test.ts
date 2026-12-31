import { describe, it, expect, beforeEach } from "vitest";
import { db } from "@/server/db";
import { designations, people, user } from "@/server/db/schema";
import { eq, inArray } from "drizzle-orm";
import {
  createPerson,
  updatePerson,
  archivePerson,
  restorePerson,
} from "@/features/people/services/people-service";
import { listDesignationsWithHolders } from "@/features/designations/services/designation-service";
import type { AuthenticatedActor } from "@/server/authorization";

const adminActor: AuthenticatedActor = {
  id: "test-admin-singleton",
  name: "Test Admin",
  email: "admin-singleton@test.local",
  role: "admin",
  isActive: true,
};

const TEST_ANSAR_IDS = [
  "SGLTEST001",
  "SGLTEST002",
  "SGLTEST003",
  "SGLTEST004",
];

describe("singleton designation enforcement (integration)", () => {
  let deputyId: string;
  let ad1Id: string;

  beforeEach(async () => {
    await db
      .insert(user)
      .values({
        id: adminActor.id,
        name: adminActor.name,
        email: adminActor.email,
        emailVerified: true,
        role: "admin",
        isActive: true,
      })
      .onConflictDoNothing();

    await db.delete(people).where(inArray(people.ansarId, TEST_ANSAR_IDS));

    const [deputy] = await db
      .select({ id: designations.id })
      .from(designations)
      .where(eq(designations.code, "deputy_head"))
      .limit(1);

    const [ad1] = await db
      .select({ id: designations.id })
      .from(designations)
      .where(eq(designations.code, "assistant_deputy_head_1"))
      .limit(1);

    deputyId = deputy.id;
    ad1Id = ad1.id;

    // Ensure clean slots for these two test designations
    await db
      .update(people)
      .set({ designationId: null })
      .where(inArray(people.designationId, [deputyId, ad1Id]));
  });

  it("blocks creating/updating a second active person with the same deputy_head", async () => {
    const first = await createPerson(
      {
        fullName: "প্রথম উপ-প্রধান",
        ansarId: "SGL-TEST-001",
        designationId: deputyId,
      },
      adminActor
    );

    const holders = await listDesignationsWithHolders();
    const deputyOption = holders.find((d) => d.id === deputyId);
    expect(deputyOption?.activeHolderId).toBe(first.id);
    expect(deputyOption?.activeHolderName).toBe("প্রথম উপ-প্রধান");

    await expect(
      createPerson(
        {
          fullName: "দ্বিতীয় উপ-প্রধান",
          ansarId: "SGL-TEST-002",
          designationId: deputyId,
        },
        adminActor
      )
    ).rejects.toThrow("প্রথম উপ-প্রধান");

    const regular = await createPerson(
      {
        fullName: "সাধারণ সদস্য",
        ansarId: "SGL-TEST-003",
        designationId: null,
      },
      adminActor
    );

    await expect(
      updatePerson(
        {
          id: regular.id,
          fullName: "সাধারণ সদস্য",
          ansarId: "SGL-TEST-003",
          designationId: deputyId,
        },
        adminActor
      )
    ).rejects.toThrow("প্রথম উপ-প্রধান");
  });

  it("frees the slot on archive and blocks restoring while occupied", async () => {
    const first = await createPerson(
      {
        fullName: "আগের সহকারী উপ-প্রধান",
        ansarId: "SGL-TEST-001",
        designationId: ad1Id,
      },
      adminActor
    );

    await archivePerson(first.id, adminActor);

    const second = await createPerson(
      {
        fullName: "নতুন সহকারী উপ-প্রধান",
        ansarId: "SGL-TEST-002",
        designationId: ad1Id,
      },
      adminActor
    );
    expect(second.designationId).toBe(ad1Id);

    await expect(restorePerson(first.id, adminActor)).rejects.toThrow(
      "নতুন সহকারী উপ-প্রধান"
    );
  });

  it("rejects direct SQL duplicate inserts via the PostgreSQL trigger", async () => {
    await db.insert(people).values({
      fullName: "সরাসরি ১",
      ansarId: "SGL-TEST-001",
      designationId: ad1Id,
      status: "active",
    });

    await expect(
      db.insert(people).values({
        fullName: "সরাসরি ২",
        ansarId: "SGL-TEST-004",
        designationId: ad1Id,
        status: "active",
      })
    ).rejects.toThrow();
  });
});
