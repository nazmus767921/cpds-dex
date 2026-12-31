import { db } from "@/server/db";
import {
  designations,
  importBatches,
  importRows,
  people,
  type ImportBatchStatus,
} from "@/server/db/schema";
import { and, desc, eq, inArray, isNotNull, ne, sql } from "drizzle-orm";
import { parseCsvString } from "@/domain/imports/csv-parser";
import {
  detectColumnMapping,
  type ColumnMapping,
  type MappedPersonPayload,
} from "@/domain/imports/column-mapper";
import {
  validateImportRows,
  type BatchValidationSummary,
} from "@/domain/imports/row-validator";
import { computeBadgeSortKey } from "@/domain/people/badge-sorter";
import { formatBangladeshiPhone } from "@/domain/people/phone";
import {
  formatAlphanumericCode,
  normalizeAlphanumericCodeOrNull,
} from "@/domain/people/code-formatter";
import { recordAuditEvent } from "@/features/audit/services/audit-service";
import {
  formatSingletonFileDuplicateErrorBn,
  isSingletonDesignationCategory,
} from "@/domain/designations/singleton";
import { assertSingletonDesignationAvailable } from "@/features/designations/services/designation-service";
import { reconcileGroupLeaderGroups } from "@/features/groups/services/group-service";
import type { AuthenticatedActor } from "@/server/authorization";

export interface CreateBatchInput {
  filename: string;
  fileHash: string;
  csvContent: string;
}

export interface ListBatchesQuery {
  page?: number;
  pageSize?: number;
  status?: ImportBatchStatus;
}

export async function createImportBatch(
  input: CreateBatchInput,
  actor: AuthenticatedActor
) {
  const parsed = await parseCsvString(input.csvContent);

  if (parsed.headers.length === 0) {
    throw new Error("আপলোড করা CSV ফাইলে কোনো কলাম বা তথ্য পাওয়া যায়নি");
  }

  const detected = detectColumnMapping(parsed.headers);

  const [batch] = await db
    .insert(importBatches)
    .values({
      sourceFilename: input.filename,
      fileHash: input.fileHash,
      uploadedById: actor.id,
      status: "staged",
      columnMapping: detected.mapping,
      totalRows: parsed.totalRows,
      validRows: 0,
      warningRows: 0,
      invalidRows: 0,
      duplicateRows: 0,
      committedRows: 0,
      summaryPayload: {
        headers: parsed.headers,
        sampleRows: parsed.rows.slice(0, 5),
        unmappedHeaders: detected.unmappedHeaders,
        missingRequiredFields: detected.missingRequiredFields,
      },
    })
    .returning();

  if (parsed.rows.length > 0) {
    // Insert raw rows in chunks of 500
    const chunkSize = 500;
    for (let i = 0; i < parsed.rows.length; i += chunkSize) {
      const chunk = parsed.rows.slice(i, i + chunkSize);
      const rowsToInsert = chunk.map((rawRow, idx) => ({
        batchId: batch.id,
        rowNumber: i + idx + 1,
        rawPayload: rawRow,
        mappedPayload: null,
        validationState: "pending" as const,
        issues: [],
        resolutionAction: "insert" as const,
      }));

      await db.insert(importRows).values(rowsToInsert);
    }
  }

  await recordAuditEvent(db, {
    entityType: "import_batch",
    entityId: batch.id,
    action: "imports:stage",
    actorUserId: actor.id,
    afterState: {
      id: batch.id,
      filename: input.filename,
      fileHash: input.fileHash,
      totalRows: parsed.totalRows,
      status: "staged",
    },
  });

  return {
    batch,
    detectedMapping: detected.mapping,
    unmappedHeaders: detected.unmappedHeaders,
    missingRequiredFields: detected.missingRequiredFields,
  };
}

export async function validateStagedBatch(
  batchId: string,
  mapping: ColumnMapping,
  actor: AuthenticatedActor
): Promise<{ batchId: string; summary: BatchValidationSummary }> {
  const [batch] = await db
    .select()
    .from(importBatches)
    .where(eq(importBatches.id, batchId));

  if (!batch) {
    throw new Error("ইমপোর্ট ব্যাচটি পাওয়া যায়নি");
  }

  if (batch.status === "committed") {
    throw new Error("ইতিমধ্যে কমিট করা ব্যাচ পুনরায় যাচাই করা সম্ভব নয়");
  }

  // 1. Fetch active designations along with active singleton holders
  const rawActiveDesignations = await db
    .select({
      id: designations.id,
      code: designations.code,
      nameBn: designations.nameBn,
      category: designations.category,
      holderName: people.fullName,
    })
    .from(designations)
    .leftJoin(
      people,
      and(eq(people.designationId, designations.id), eq(people.status, "active"))
    )
    .where(eq(designations.isActive, true));

  const designationLookupMap = new Map<
    string,
    { id: string; code: string; name_bn: string; category: string; activeHolderName: string | null }
  >();
  for (const d of rawActiveDesignations) {
    if (designationLookupMap.has(d.id)) continue;
    designationLookupMap.set(d.id, {
      id: d.id,
      code: d.code,
      name_bn: d.nameBn,
      category: d.category,
      activeHolderName: isSingletonDesignationCategory(d.category)
        ? (d.holderName ?? null)
        : null,
    });
  }
  const activeDesignations = Array.from(designationLookupMap.values());

  // 2. Fetch existing active Ansar IDs from database
  const existingPeopleRows = await db
    .select({ ansarId: people.ansarId })
    .from(people)
    .where(
      and(
        eq(people.status, "active"),
        isNotNull(people.ansarId),
        ne(people.ansarId, "")
      )
    );

  const existingAnsarIds = new Set<string>();
  for (const p of existingPeopleRows) {
    if (p.ansarId) {
      existingAnsarIds.add(p.ansarId.trim());
      const fmt = formatAlphanumericCode(p.ansarId);
      if (fmt) existingAnsarIds.add(fmt);
    }
  }

  // 3. Fetch all rows for this batch
  const batchRows = await db
    .select()
    .from(importRows)
    .where(eq(importRows.batchId, batchId))
    .orderBy(importRows.rowNumber);

  const rawRows = batchRows.map(
    (r) => r.rawPayload as Record<string, string>
  );

  // 4. Validate rows
  const validationResult = validateImportRows(rawRows, mapping, {
    designations: activeDesignations,
    existingAnsarIds,
  });

  // 5. Update rows and batch inside transaction
  await db.transaction(async (tx) => {
    const CHUNK_SIZE = 50;
    const updateTasks: (() => Promise<unknown>)[] = [];

    for (const vRow of validationResult.rows) {
      const dbRow = batchRows[vRow.rowNumber - 1];
      if (!dbRow) continue;

      const resolutionAction =
        vRow.validationState === "valid" || vRow.validationState === "warning"
          ? "insert"
          : "skip";

      updateTasks.push(() =>
        tx
          .update(importRows)
          .set({
            mappedPayload: {
              ...vRow.mappedPayload,
              resolvedDesignationId: vRow.resolvedDesignationId,
              badgeSortKey: vRow.badgeSortKey,
            },
            validationState: vRow.validationState,
            issues: vRow.issues,
            resolutionAction,
          })
          .where(eq(importRows.id, dbRow.id))
      );
    }

    for (let i = 0; i < updateTasks.length; i += CHUNK_SIZE) {
      await Promise.all(updateTasks.slice(i, i + CHUNK_SIZE).map((fn) => fn()));
    }

    await tx
      .update(importBatches)
      .set({
        status: "validated",
        columnMapping: mapping,
        validRows: validationResult.summary.validRows,
        warningRows: validationResult.summary.warningRows,
        invalidRows: validationResult.summary.invalidRows,
        duplicateRows: validationResult.summary.duplicateRows,
      })
      .where(eq(importBatches.id, batchId));

    await recordAuditEvent(
      tx,
      {
        entityType: "import_batch",
        entityId: batchId,
        action: "imports:validate",
        actorUserId: actor.id,
        afterState: {
          batchId,
          status: "validated",
          summary: validationResult.summary,
        },
      }
    );
  });

  return {
    batchId,
    summary: validationResult.summary,
  };
}

export async function commitImportBatch(
  batchId: string,
  actor: AuthenticatedActor
): Promise<{ batchId: string; committedRows: number }> {
  return await db.transaction(async (tx) => {
    const [batch] = await tx
      .select()
      .from(importBatches)
      .where(eq(importBatches.id, batchId));

    if (!batch) {
      throw new Error("ইমপোর্ট ব্যাচটি পাওয়া যায়নি");
    }

    if (batch.status !== "validated") {
      throw new Error(
        `ব্যাচটি কমিট করার উপযুক্ত অবস্থায় নেই (বর্তমান অবস্থা: ${batch.status})`
      );
    }

    // Select rows marked for insertion with valid or warning state
    const rowsToCommit = await tx
      .select()
      .from(importRows)
      .where(
        and(
          eq(importRows.batchId, batchId),
          eq(importRows.resolutionAction, "insert"),
          inArray(importRows.validationState, ["valid", "warning"])
        )
      )
      .orderBy(importRows.rowNumber);

    // Defense-in-depth: ensure no singleton designation conflicts in batch or DB
    const singletonIds = new Map<string, string>();
    const allDesRows = await tx
      .select({
        id: designations.id,
        nameBn: designations.nameBn,
        category: designations.category,
      })
      .from(designations);
    for (const d of allDesRows) {
      if (isSingletonDesignationCategory(d.category)) {
        singletonIds.set(d.id, d.nameBn);
      }
    }

    const claimedSingletons = new Map<string, number>();
    for (const row of rowsToCommit) {
      const payload = (row.mappedPayload || {}) as MappedPersonPayload & {
        resolvedDesignationId?: string | null;
      };
      const desId = payload.resolvedDesignationId;
      if (desId && singletonIds.has(desId)) {
        const firstRow = claimedSingletons.get(desId);
        if (firstRow !== undefined) {
          throw new Error(
            formatSingletonFileDuplicateErrorBn(
              singletonIds.get(desId) ?? desId,
              firstRow
            )
          );
        }
        claimedSingletons.set(desId, row.rowNumber);
        await assertSingletonDesignationAvailable(tx, desId);
      }
    }

    let committedCount = 0;
    const CHUNK_SIZE = 100;

    for (let i = 0; i < rowsToCommit.length; i += CHUNK_SIZE) {
      const chunk = rowsToCommit.slice(i, i + CHUNK_SIZE);
      const valuesToInsert = chunk.map((row) => {
        const payload = (row.mappedPayload || {}) as MappedPersonPayload & {
          resolvedDesignationId?: string | null;
          badgeSortKey?: string | null;
        };

        const badgeNoOriginal = payload.badge_no_original?.trim() || null;
        const badgeSortKey = badgeNoOriginal
          ? computeBadgeSortKey(badgeNoOriginal)
          : null;

        return {
          fullName: payload.name.trim(),
          ansarId: formatAlphanumericCode(payload.ansar_id),
          codeNo: normalizeAlphanumericCodeOrNull(payload.code_no),
          phone: payload.phone?.trim() ? formatBangladeshiPhone(payload.phone) : null,
          badgeNoOriginal,
          badgeSortKey,
          fatherName: payload.father_name?.trim() || null,
          motherName: payload.mother_name?.trim() || null,
          designationId: payload.resolvedDesignationId || null,
          status: "active" as const,
          createdById: actor.id,
          updatedById: actor.id,
        };
      });

      const insertedPeople = await tx
        .insert(people)
        .values(valuesToInsert)
        .returning({ id: people.id });

      if (insertedPeople.length > 0) {
        const pairs = chunk
          .map((row, idx) => {
            const person = insertedPeople[idx];
            return person ? sql`(${row.id}::uuid, ${person.id}::uuid)` : null;
          })
          .filter((p): p is NonNullable<typeof p> => p !== null);

        if (pairs.length > 0) {
          await tx.execute(sql`
            UPDATE import_rows AS ir
            SET committed_person_id = v.person_id
            FROM (VALUES ${sql.join(pairs, sql`, `)}) AS v(row_id, person_id)
            WHERE ir.id = v.row_id
          `);
        }
      }

      committedCount += insertedPeople.length;
    }

    // Auto-create groups for any newly committed group leaders
    await reconcileGroupLeaderGroups(actor, tx);

    await tx
      .update(importBatches)
      .set({
        status: "committed",
        committedRows: committedCount,
        committedAt: new Date(),
      })
      .where(eq(importBatches.id, batchId));

    await recordAuditEvent(
      tx,
      {
        entityType: "import_batch",
        entityId: batchId,
        action: "imports:commit",
        actorUserId: actor.id,
        afterState: {
          batchId,
          committedRows: committedCount,
          status: "committed",
        },
      }
    );

    return {
      batchId,
      committedRows: committedCount,
    };
  });
}

export async function cancelImportBatch(
  batchId: string,
  actor: AuthenticatedActor
) {
  const [batch] = await db
    .select()
    .from(importBatches)
    .where(eq(importBatches.id, batchId));

  if (!batch) {
    throw new Error("ইমপোর্ট ব্যাচটি পাওয়া যায়নি");
  }

  if (batch.status === "committed") {
    throw new Error("ইতিমধ্যে কমিট করা ব্যাচ বাতিল করা সম্ভব নয়");
  }

  await db
    .update(importBatches)
    .set({
      status: "cancelled",
    })
    .where(eq(importBatches.id, batchId));

  await recordAuditEvent(db, {
    entityType: "import_batch",
    entityId: batchId,
    action: "imports:cancel",
    actorUserId: actor.id,
    afterState: {
      batchId,
      status: "cancelled",
    },
  });
}

export async function getImportBatch(batchId: string) {
  const [batch] = await db
    .select()
    .from(importBatches)
    .where(eq(importBatches.id, batchId));

  if (!batch) return null;

  const rows = await db
    .select()
    .from(importRows)
    .where(eq(importRows.batchId, batchId))
    .orderBy(importRows.rowNumber);

  return {
    batch,
    rows,
  };
}

export async function listImportBatches(query: ListBatchesQuery = {}) {
  const page = Math.max(1, query.page ?? 1);
  const pageSize = Math.min(100, Math.max(1, query.pageSize ?? 10));
  const offset = (page - 1) * pageSize;

  const conditions = [];
  if (query.status) {
    conditions.push(eq(importBatches.status, query.status));
  }

  const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

  const [totalResult] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(importBatches)
    .where(whereClause);

  const total = totalResult?.count ?? 0;

  const batches = await db
    .select()
    .from(importBatches)
    .where(whereClause)
    .orderBy(desc(importBatches.createdAt))
    .limit(pageSize)
    .offset(offset);

  return {
    batches,
    total,
    page,
    pageSize,
    totalPages: Math.ceil(total / pageSize),
  };
}
