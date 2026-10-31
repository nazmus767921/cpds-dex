import { describe, it, expect, afterEach } from "vitest";
import { db } from "@/server/db";
import { people } from "@/server/db/schema";
import { eq } from "drizzle-orm";

describe("Ansar ID Database Uniqueness", () => {
  const testAnsarId = "TEST-ANSAR-UNIQUE-001";

  afterEach(async () => {
    try {
      await db.delete(people).where(eq(people.ansarId, testAnsarId));
    } catch {
      // ignore cleanup errors if table locked or not inserted
    }
  });

  it("rejects duplicate non-empty ansar_id at database level", async () => {
    await db.insert(people).values({
      fullName: "First Person",
      ansarId: testAnsarId,
    });

    await expect(
      db.insert(people).values({
        fullName: "Second Person",
        ansarId: testAnsarId,
      })
    ).rejects.toThrow();
  });

  it("permits multiple records with null or empty ansar_id", async () => {
    const [p1] = await db
      .insert(people)
      .values({ fullName: "Null Person 1", ansarId: null })
      .returning();
    const [p2] = await db
      .insert(people)
      .values({ fullName: "Null Person 2", ansarId: null })
      .returning();

    expect(p1.id).toBeDefined();
    expect(p2.id).toBeDefined();

    await db.delete(people).where(eq(people.id, p1.id));
    await db.delete(people).where(eq(people.id, p2.id));
  });
});
