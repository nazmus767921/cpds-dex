import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { db } from "@/server/db";
import { people, user, importBatches, importRows } from "@/server/db/schema";
import { eq, inArray } from "drizzle-orm";
import {
  createImportBatch,
  validateStagedBatch,
  commitImportBatch,
  getImportBatch,
} from "@/features/imports/services/import-service";
import type { AuthenticatedActor } from "@/server/authorization";

describe("Import Service Integration", () => {
  let adminActor: AuthenticatedActor;
  const createdPersonIds: string[] = [];
  const createdBatchIds: string[] = [];

  const uniqueId1 = `IMP${Date.now()}001`;
  const uniqueId2 = `IMP${Date.now()}002`;

  beforeAll(async () => {
    const [adminRow] = await db
      .insert(user)
      .values({
        id: crypto.randomUUID(),
        name: "Import Service Admin",
        email: `import-admin-${Date.now()}@cpds.local`,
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
    if (createdPersonIds.length > 0) {
      await db.delete(people).where(inArray(people.id, createdPersonIds));
    }
    if (createdBatchIds.length > 0) {
      await db.delete(importRows).where(inArray(importRows.batchId, createdBatchIds));
      await db.delete(importBatches).where(inArray(importBatches.id, createdBatchIds));
    }
  });

  it("stages a CSV import batch and creates pending import rows", async () => {
    const csvContent = `নাম,আইডি নং,মোবাইল নং,ব্যাজ নং
মোঃ রফিকুল ইসলাম,${uniqueId1},01711223344,১৬/২
নাজমুল হক,${uniqueId2},01822334455,১৬/১০`;

    const { batch, detectedMapping } = await createImportBatch(
      {
        filename: "test_roster.csv",
        fileHash: "hash-12345",
        csvContent,
      },
      adminActor
    );

    createdBatchIds.push(batch.id);

    expect(batch.id).toBeTruthy();
    expect(batch.status).toBe("staged");
    expect(batch.totalRows).toBe(2);
    expect(detectedMapping.name).toBe("নাম");
    expect(detectedMapping.ansar_id).toBe("আইডি নং");
    expect(detectedMapping.phone).toBe("মোবাইল নং");
    expect(detectedMapping.badge_no_original).toBe("ব্যাজ নং");

    const batchDetails = await getImportBatch(batch.id);
    expect(batchDetails).not.toBeNull();
    expect(batchDetails?.rows.length).toBe(2);
    expect(batchDetails?.rows[0].validationState).toBe("pending");
  });

  it("validates staged batch against schema and existing records", async () => {
    const csvContent = `নাম,আইডি নং,মোবাইল নং,ব্যাজ নং
মোঃ রফিকুল ইসলাম,${uniqueId1},01711223344,১৬/২
অনুপস্থিত নাম,,01822334455,১৬/৩`; // row 2 missing both name & ansar_id

    const { batch, detectedMapping } = await createImportBatch(
      {
        filename: "test_validate.csv",
        fileHash: "hash-67890",
        csvContent,
      },
      adminActor
    );
    createdBatchIds.push(batch.id);

    const validation = await validateStagedBatch(
      batch.id,
      detectedMapping,
      adminActor
    );

    expect(validation.summary.totalRows).toBe(2);
    expect(validation.summary.validRows).toBe(1);
    expect(validation.summary.invalidRows).toBe(1);

    const updatedBatch = await getImportBatch(batch.id);
    expect(updatedBatch?.batch.status).toBe("validated");
    expect(updatedBatch?.rows[0].validationState).toBe("valid");
    expect(updatedBatch?.rows[1].validationState).toBe("invalid");
  });

  it("commits valid rows atomically and links to people records", async () => {
    const csvContent = `নাম,আইডি নং,মোবাইল নং,ব্যাজ নং
মোঃ টেস্ট ১,${uniqueId1},01711000001,১৬/১
মোঃ টেস্ট ২,${uniqueId2},01711000002,১৬/২`;

    const { batch, detectedMapping } = await createImportBatch(
      {
        filename: "test_commit.csv",
        fileHash: `hash-${Date.now()}`,
        csvContent,
      },
      adminActor
    );
    createdBatchIds.push(batch.id);

    await validateStagedBatch(batch.id, detectedMapping, adminActor);

    const commitResult = await commitImportBatch(batch.id, adminActor);

    expect(commitResult.committedRows).toBe(2);
    expect(commitResult.batchId).toBe(batch.id);

    const committedBatch = await getImportBatch(batch.id);
    expect(committedBatch?.batch.status).toBe("committed");
    expect(committedBatch?.batch.committedRows).toBe(2);

    const firstCommittedPersonId = committedBatch?.rows[0].committedPersonId;
    expect(firstCommittedPersonId).toBeTruthy();

    if (firstCommittedPersonId) {
      createdPersonIds.push(firstCommittedPersonId);
      const [person] = await db
        .select()
        .from(people)
        .where(eq(people.id, firstCommittedPersonId));

      expect(person).toBeTruthy();
      expect(person.fullName).toBe("মোঃ টেস্ট ১");
      expect(person.ansarId).toBe(uniqueId1);
      // Verify leading zero preservation in phone
      expect(person.phone).toBe("01711-000 001");
      expect(person.badgeNoOriginal).toBe("১৬/১");
      expect(person.badgeSortKey).toBeTruthy();
    }

    const secondCommittedPersonId = committedBatch?.rows[1].committedPersonId;
    if (secondCommittedPersonId) {
      createdPersonIds.push(secondCommittedPersonId);
    }
  });
});
