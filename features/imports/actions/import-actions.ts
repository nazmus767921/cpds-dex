"use server";

import { revalidatePath } from "next/cache";
import { CACHE_TAGS, invalidateCacheTags } from "@/server/cache/tags";
import { createHash } from "node:crypto";
import { getCurrentActor } from "@/server/auth";
import {
  assertAuthenticatedActor,
  assertPermission,
} from "@/server/authorization";
import {
  cancelImportBatch,
  commitImportBatch,
  createImportBatch,
  getImportBatch,
  validateStagedBatch,
} from "../services/import-service";
import type { ColumnMapping } from "@/domain/imports/column-mapper";
import { parseExcelToCsvString } from "@/domain/imports/excel-parser";

const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024; // 5MB

export async function uploadAndStageCsvAction(formData: FormData) {
  const actor = await getCurrentActor();
  const verifiedActor = assertAuthenticatedActor(actor);
  assertPermission(verifiedActor, "imports:manage");

  const file = formData.get("file") as File | null;
  if (!file) {
    return {
      success: false,
      error: "কোনো ফাইল নির্বাচন করা হয়নি",
    };
  }

  if (file.size > MAX_FILE_SIZE_BYTES) {
    return {
      success: false,
      error: "ফাইলের আকার ৫ মেগাবাইটের (5MB) বেশি হতে পারবে না",
    };
  }

  const filename = file.name || "roster.csv";
  const lowerName = filename.toLowerCase();
  const isCsv = lowerName.endsWith(".csv");
  const isXlsx = lowerName.endsWith(".xlsx");

  if (!isCsv && !isXlsx) {
    return {
      success: false,
      error: "শুধুমাত্র Excel (.xlsx) বা CSV (.csv) ফরম্যাটের ফাইল আপলোড করুন",
    };
  }

  try {
    let csvContent: string;
    if (isXlsx) {
      const arrayBuffer = await file.arrayBuffer();
      csvContent = await parseExcelToCsvString(Buffer.from(arrayBuffer));
    } else {
      csvContent = await file.text();
    }

    if (!csvContent.trim()) {
      return {
        success: false,
        error: "আপলোড করা ফাইলটি ফাঁকা বা কোনো তথ্য পাওয়া যায়নি",
      };
    }

    const fileHash = createHash("sha256").update(csvContent).digest("hex");

    const result = await createImportBatch(
      {
        filename,
        fileHash,
        csvContent,
      },
      verifiedActor
    );

    return {
      success: true,
      batchId: result.batch.id,
      detectedMapping: result.detectedMapping,
      unmappedHeaders: result.unmappedHeaders,
      missingRequiredFields: result.missingRequiredFields,
    };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : "ফাইল প্রক্রিয়াকরণে ব্যর্থ হয়েছে",
    };
  }
}

export async function validateBatchMappingAction(
  batchId: string,
  mapping: ColumnMapping
) {
  const actor = await getCurrentActor();
  const verifiedActor = assertAuthenticatedActor(actor);
  assertPermission(verifiedActor, "imports:manage");

  if (!batchId) {
    return {
      success: false,
      error: "ব্যাচ আইডি অনুপস্থিত",
    };
  }

  try {
    const result = await validateStagedBatch(batchId, mapping, verifiedActor);
    return {
      success: true,
      summary: result.summary,
    };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : "যাচাইকরণ ব্যর্থ হয়েছে",
    };
  }
}

export async function commitBatchAction(batchId: string) {
  const actor = await getCurrentActor();
  const verifiedActor = assertAuthenticatedActor(actor);
  assertPermission(verifiedActor, "imports:manage");

  if (!batchId) {
    return {
      success: false,
      error: "ব্যাচ আইডি অনুপস্থিত",
    };
  }

  try {
    const result = await commitImportBatch(batchId, verifiedActor);
    invalidateCacheTags(
      CACHE_TAGS.people,
      CACHE_TAGS.groups,
      CACHE_TAGS.reports,
      CACHE_TAGS.imports,
      CACHE_TAGS.importBatch(batchId)
    );
    revalidatePath("/people");
    revalidatePath("/groups");
    revalidatePath("/reports");
    revalidatePath("/imports");
    return {
      success: true,
      committedRows: result.committedRows,
    };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : "কমিট করতে ব্যর্থ হয়েছে",
    };
  }
}

export async function getBatchRowsAction(batchId: string) {
  const actor = await getCurrentActor();
  const verifiedActor = assertAuthenticatedActor(actor);
  assertPermission(verifiedActor, "imports:manage");

  try {
    const data = await getImportBatch(batchId);
    if (!data) {
      return { success: false, error: "ব্যাচ পাওয়া যায়নি" };
    }
    return {
      success: true,
      batch: data.batch,
      rows: data.rows,
    };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : "ব্যাচ তথ্য লোড করতে ব্যর্থ",
    };
  }
}

export async function cancelBatchAction(batchId: string) {
  const actor = await getCurrentActor();
  const verifiedActor = assertAuthenticatedActor(actor);
  assertPermission(verifiedActor, "imports:manage");

  try {
    await cancelImportBatch(batchId, verifiedActor);
    invalidateCacheTags(
      CACHE_TAGS.groups,
      CACHE_TAGS.reports,
      CACHE_TAGS.imports,
      CACHE_TAGS.importBatch(batchId)
    );
    revalidatePath("/groups");
    revalidatePath("/reports");
    revalidatePath("/imports");
    return { success: true };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : "বাতিল করতে ব্যর্থ হয়েছে",
    };
  }
}
