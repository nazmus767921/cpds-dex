import { describe, it, expect } from "vitest";
import { db } from "@/server/db";
import { reportRuns, user } from "@/server/db/schema";
import { eq } from "drizzle-orm";

describe("report_runs schema extensions", () => {
  it("persists and retrieves notes and zipStorageKey fields", async () => {
    const [testUser] = await db.select().from(user).limit(1);
    expect(testUser).toBeDefined();

    const [inserted] = await db
      .insert(reportRuns)
      .values({
        reportType: "group_all",
        eventName: "Schema Test Event",
        divisionName: "Test Division",
        locationName: "Test Location",
        reportDate: "2026-11-01",
        notes: "Official Test Run Note",
        zipStorageKey: "storage/reports/test-zip.zip",
        createdById: testUser.id,
      })
      .returning();

    expect(inserted.notes).toBe("Official Test Run Note");
    expect(inserted.zipStorageKey).toBe("storage/reports/test-zip.zip");

    const [retrieved] = await db
      .select()
      .from(reportRuns)
      .where(eq(reportRuns.id, inserted.id));

    expect(retrieved.notes).toBe("Official Test Run Note");
    expect(retrieved.zipStorageKey).toBe("storage/reports/test-zip.zip");

    // Cleanup
    await db.delete(reportRuns).where(eq(reportRuns.id, inserted.id));
  });
});
