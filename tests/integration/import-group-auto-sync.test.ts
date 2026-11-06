import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { db } from "@/server/db";
import { groups, people, user, importBatches, importRows, designations } from "@/server/db/schema";
import { and, eq, inArray } from "drizzle-orm";
import {
  createImportBatch,
  validateStagedBatch,
  commitImportBatch,
} from "@/features/imports/services/import-service";
import type { AuthenticatedActor } from "@/server/authorization";

describe("Import Group Auto-Sync Integration", () => {
  let adminActor: AuthenticatedActor;
  const createdPersonIds: string[] = [];
  const createdBatchIds: string[] = [];
  const createdGroupIds: string[] = [];

  const uniqueId1 = `IMP-GL-${Date.now()}-001`;
  const uniqueId2 = `IMP-MEM-${Date.now()}-002`;

  beforeAll(async () => {
    const [adminRow] = await db
      .insert(user)
      .values({
        id: crypto.randomUUID(),
        name: "Import Group Sync Admin",
        email: `import-groupsync-${Date.now()}@cpds.local`,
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
  });

  afterAll(async () => {
    if (createdGroupIds.length > 0) {
      await db.delete(groups).where(inArray(groups.id, createdGroupIds));
    }
    if (createdPersonIds.length > 0) {
      await db.delete(people).where(inArray(people.id, createdPersonIds));
    }
    if (createdBatchIds.length > 0) {
      await db.delete(importRows).where(inArray(importRows.batchId, createdBatchIds));
      await db.delete(importBatches).where(inArray(importBatches.id, createdBatchIds));
    }
  });

  it("automatically creates a group for imported person with 'গ্রুপ লিডার' designation", async () => {
    const csvContent = `নাম,আইডি নং,মোবাইল নং,ব্যাজ নং,পদবি
আমিরুল ইসলাম,${uniqueId1},01711223388,১০,গ্রুপ লিডার
কামরুল হাসান,${uniqueId2},01822334499,১১,সাধারণ সদস্য`;

    const { batch, detectedMapping } = await createImportBatch(
      {
        filename: "import_group_leaders.csv",
        fileHash: `hash-${Date.now()}`,
        csvContent,
      },
      adminActor
    );
    createdBatchIds.push(batch.id);

    await validateStagedBatch(batch.id, detectedMapping, adminActor);
    const commitResult = await commitImportBatch(batch.id, adminActor);

    expect(commitResult.committedRows).toBe(2);

    // Fetch the imported group leader
    const [importedLeader] = await db
      .select()
      .from(people)
      .where(eq(people.ansarId, uniqueId1));

    expect(importedLeader).toBeDefined();
    createdPersonIds.push(importedLeader.id);

    // Verify an active group was automatically generated for this leader
    const [autoGroup] = await db
      .select()
      .from(groups)
      .where(and(eq(groups.leaderPersonId, importedLeader.id), eq(groups.status, "active")));

    expect(autoGroup).toBeDefined();
    expect(autoGroup.leaderPersonId).toBe(importedLeader.id);
    createdGroupIds.push(autoGroup.id);
  });
});
