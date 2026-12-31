import {
  applyColumnMapping,
  type ColumnMapping,
  type MappedPersonPayload,
} from "./column-mapper";
import { computeBadgeSortKey } from "@/domain/people/badge-sorter";
import { formatBangladeshiPhone } from "@/domain/people/phone";
import {
  formatAlphanumericCode,
  normalizeAlphanumericCodeOrNull,
} from "@/domain/people/code-formatter";
import {
  formatSingletonConflictErrorBn,
  formatSingletonFileDuplicateErrorBn,
  isSingletonDesignationCategory,
} from "@/domain/designations/singleton";

export interface DesignationLookupItem {
  id: string;
  code: string;
  name_bn: string;
  category?: string;
  activeHolderName?: string | null;
}

export interface ValidationContext {
  designations: DesignationLookupItem[];
  existingAnsarIds: Set<string>;
}

export interface RowIssue {
  field?: string;
  code: string;
  message_bn: string;
  severity: "error" | "warning";
}

export type ImportRowState = "valid" | "warning" | "invalid" | "duplicate";

export interface ValidatedRow {
  rowNumber: number;
  rawPayload: Record<string, string>;
  mappedPayload: MappedPersonPayload;
  validationState: ImportRowState;
  issues: RowIssue[];
  resolvedDesignationId: string | null;
  badgeSortKey: string | null;
}

export interface BatchValidationSummary {
  totalRows: number;
  validRows: number;
  warningRows: number;
  invalidRows: number;
  duplicateRows: number;
}

export interface ValidatedImportBatchResult {
  rows: ValidatedRow[];
  summary: BatchValidationSummary;
}

/**
 * Validates a batch of raw CSV rows against column mappings and domain constraints.
 * Detects intra-batch duplicate Ansar IDs and collisions against existing database records.
 * Resolves designation references and computes natural badge sort keys.
 */
export function validateImportRows(
  rawRows: Record<string, string>[],
  mapping: ColumnMapping,
  context: ValidationContext
): ValidatedImportBatchResult {
  const seenAnsarIdsInFile = new Set<string>();
  const seenSingletonDesignationsInFile = new Map<string, number>();
  const validatedRows: ValidatedRow[] = [];

  let validCount = 0;
  let warningCount = 0;
  let invalidCount = 0;
  let duplicateCount = 0;

  // Build normalized lookup maps for designations
  const designationById = new Map<string, DesignationLookupItem>();
  const designationByName = new Map<string, string>();
  const designationByCode = new Map<string, string>();

  for (const d of context.designations) {
    designationById.set(d.id, d);
    designationByName.set(d.name_bn.trim(), d.id);
    designationByCode.set(d.code.trim().toLowerCase(), d.id);
  }

  for (let index = 0; index < rawRows.length; index++) {
    const rowNumber = index + 1;
    const rawPayload = rawRows[index];
    const mappedPayload = applyColumnMapping(rawPayload, mapping);
    mappedPayload.ansar_id = formatAlphanumericCode(mappedPayload.ansar_id);
    if (mappedPayload.code_no) {
      mappedPayload.code_no = normalizeAlphanumericCodeOrNull(mappedPayload.code_no) ?? "";
    }
    if (mappedPayload.phone) {
      mappedPayload.phone = formatBangladeshiPhone(mappedPayload.phone);
    }
    const issues: RowIssue[] = [];

    const name = mappedPayload.name.trim();
    const ansarId = mappedPayload.ansar_id.trim();
    const badgeOriginal = mappedPayload.badge_no_original.trim();
    const designationInput = mappedPayload.designation_name.trim();

    // 1. Required field: Name
    if (!name) {
      issues.push({
        field: "name",
        code: "MISSING_NAME",
        message_bn: "নাম আবশ্যক",
        severity: "error",
      });
    }

    // 2. Required field: Ansar ID
    let isDuplicate = false;
    if (!ansarId) {
      issues.push({
        field: "ansar_id",
        code: "MISSING_ANSAR_ID",
        message_bn: "আনসার আইডি আবশ্যক",
        severity: "error",
      });
    } else {
      // 3. Intra-batch duplicate check
      if (seenAnsarIdsInFile.has(ansarId)) {
        isDuplicate = true;
        issues.push({
          field: "ansar_id",
          code: "DUPLICATE_ANSAR_ID_IN_FILE",
          message_bn: `ফাইলে একাধিক সারিতে একই আনসার আইডি (${ansarId}) পাওয়া গেছে`,
          severity: "error",
        });
      } else {
        seenAnsarIdsInFile.add(ansarId);
      }

      // 4. Existing database collision check
      const rawAnsarId = mapping.ansar_id ? rawPayload[mapping.ansar_id]?.trim() : undefined;
      if (context.existingAnsarIds.has(ansarId) || (rawAnsarId && context.existingAnsarIds.has(rawAnsarId))) {
        isDuplicate = true;
        issues.push({
          field: "ansar_id",
          code: "DUPLICATE_ANSAR_ID_IN_DATABASE",
          message_bn: `এই আনসার আইডিটি (${ansarId}) ইতিমধ্যে ডাটাবেজে সংরক্ষিত রয়েছে`,
          severity: "error",
        });
      }
    }

    // 5. Designation resolution
    let resolvedDesignationId: string | null = null;
    if (designationInput) {
      resolvedDesignationId =
        designationByName.get(designationInput) ||
        designationByCode.get(designationInput.toLowerCase()) ||
        null;

      if (!resolvedDesignationId) {
        issues.push({
          field: "designation_name",
          code: "UNKNOWN_DESIGNATION",
          message_bn: `পদবি "${designationInput}" তালিকাভুক্ত নয়`,
          severity: "warning",
        });
      } else {
        const desMeta = designationById.get(resolvedDesignationId);
        if (desMeta && isSingletonDesignationCategory(desMeta.category)) {
          if (desMeta.activeHolderName) {
            issues.push({
              field: "designation_name",
              code: "SINGLETON_DESIGNATION_ALREADY_OCCUPIED",
              message_bn: formatSingletonConflictErrorBn(
                desMeta.name_bn,
                desMeta.activeHolderName
              ),
              severity: "error",
            });
          } else {
            const firstRow = seenSingletonDesignationsInFile.get(resolvedDesignationId);
            if (firstRow !== undefined) {
              issues.push({
                field: "designation_name",
                code: "DUPLICATE_SINGLETON_DESIGNATION_IN_FILE",
                message_bn: formatSingletonFileDuplicateErrorBn(
                  desMeta.name_bn,
                  firstRow
                ),
                severity: "error",
              });
            } else {
              seenSingletonDesignationsInFile.set(resolvedDesignationId, rowNumber);
            }
          }
        }
      }
    }

    // 6. Compute badge sort key
    const badgeSortKey = badgeOriginal ? computeBadgeSortKey(badgeOriginal) : null;

    // 7. Determine overall row validation state
    let validationState: ImportRowState;
    if (isDuplicate) {
      validationState = "duplicate";
      duplicateCount++;
    } else if (issues.some((i) => i.severity === "error")) {
      validationState = "invalid";
      invalidCount++;
    } else if (issues.some((i) => i.severity === "warning")) {
      validationState = "warning";
      warningCount++;
    } else {
      validationState = "valid";
      validCount++;
    }

    validatedRows.push({
      rowNumber,
      rawPayload,
      mappedPayload,
      validationState,
      issues,
      resolvedDesignationId,
      badgeSortKey,
    });
  }

  return {
    rows: validatedRows,
    summary: {
      totalRows: rawRows.length,
      validRows: validCount,
      warningRows: warningCount,
      invalidRows: invalidCount,
      duplicateRows: duplicateCount,
    },
  };
}
