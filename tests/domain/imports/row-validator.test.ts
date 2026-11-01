import { describe, expect, it } from "vitest";
import {
  validateImportRows,
  type DesignationLookupItem,
  type ValidationContext,
} from "@/domain/imports/row-validator";
import { type ColumnMapping } from "@/domain/imports/column-mapper";

describe("domain/imports/row-validator", () => {
  const activeDesignations: DesignationLookupItem[] = [
    {
      id: "desig-1",
      code: "deputy_head",
      name_bn: "উপ-প্রধান",
    },
    {
      id: "desig-2",
      code: "assistant_deputy_head_1",
      name_bn: "সহকারী উপ-প্রধান - ১",
    },
    {
      id: "desig-3",
      code: "group_leader",
      name_bn: "গ্রুপ লিডার",
    },
  ];

  const standardMapping: ColumnMapping = {
    name: "name",
    ansar_id: "ansar_id",
    code_no: "code_no",
    phone: "phone",
    badge_no_original: "badge_no",
    father_name: "father_name",
    mother_name: "mother_name",
    designation_name: "designation",
  };

  it("marks a complete valid row as 'valid' and computes badgeSortKey and resolves designation", () => {
    const rawRows = [
      {
        name: "মোঃ নাজমুল সাকিব",
        ansar_id: "001234",
        code_no: "045",
        phone: "01711223344",
        badge_no: "১৬/২",
        father_name: "আব্দুল কাদের",
        mother_name: "ফাতেমা বেগম",
        designation: "সহকারী উপ-প্রধান - ১",
      },
    ];

    const context: ValidationContext = {
      designations: activeDesignations,
      existingAnsarIds: new Set<string>(),
    };

    const result = validateImportRows(rawRows, standardMapping, context);

    expect(result.summary.totalRows).toBe(1);
    expect(result.summary.validRows).toBe(1);
    expect(result.summary.invalidRows).toBe(0);
    expect(result.summary.duplicateRows).toBe(0);

    const row = result.rows[0];
    expect(row.validationState).toBe("valid");
    expect(row.resolvedDesignationId).toBe("desig-2");
    expect(row.badgeSortKey).toBeTruthy();
    expect(row.mappedPayload.ansar_id).toBe("001234");
    expect(row.mappedPayload.phone).toBe("01711-223 344");
  });

  it("adds a zero at the start of phone numbers that do not start with 0", () => {
    const rawRows = [
      {
        name: "মোঃ রাসেল",
        ansar_id: "009988",
        phone: "1914890139", // missing leading 0
      },
    ];

    const context: ValidationContext = {
      designations: activeDesignations,
      existingAnsarIds: new Set<string>(),
    };

    const result = validateImportRows(rawRows, standardMapping, context);
    expect(result.summary.validRows).toBe(1);
    expect(result.rows[0].mappedPayload.phone).toBe("01914-890 139");
  });

  it("marks rows with missing required name or ansar_id as 'invalid'", () => {
    const rawRows = [
      {
        name: "", // missing name
        ansar_id: "001234",
      },
      {
        name: "আব্দুর রহিম",
        ansar_id: "", // missing ansar_id
      },
    ];

    const context: ValidationContext = {
      designations: activeDesignations,
      existingAnsarIds: new Set<string>(),
    };

    const result = validateImportRows(rawRows, standardMapping, context);

    expect(result.summary.totalRows).toBe(2);
    expect(result.summary.invalidRows).toBe(2);
    expect(result.summary.validRows).toBe(0);

    expect(result.rows[0].validationState).toBe("invalid");
    expect(result.rows[0].issues.some((i) => i.code === "MISSING_NAME")).toBe(true);

    expect(result.rows[1].validationState).toBe("invalid");
    expect(result.rows[1].issues.some((i) => i.code === "MISSING_ANSAR_ID")).toBe(true);
  });

  it("detects intra-batch duplicate Ansar IDs within the same CSV", () => {
    const rawRows = [
      {
        name: "প্রথম ব্যক্তি",
        ansar_id: "998877",
      },
      {
        name: "দ্বিতীয় ব্যক্তি",
        ansar_id: "998877", // Duplicate Ansar ID in the same file!
      },
    ];

    const context: ValidationContext = {
      designations: activeDesignations,
      existingAnsarIds: new Set<string>(),
    };

    const result = validateImportRows(rawRows, standardMapping, context);

    expect(result.summary.totalRows).toBe(2);
    expect(result.summary.validRows).toBe(1);
    expect(result.summary.duplicateRows).toBe(1);

    expect(result.rows[0].validationState).toBe("valid");
    expect(result.rows[1].validationState).toBe("duplicate");
    expect(
      result.rows[1].issues.some((i) => i.code === "DUPLICATE_ANSAR_ID_IN_FILE")
    ).toBe(true);
  });

  it("detects duplicates against existing Ansar IDs in the database", () => {
    const rawRows = [
      {
        name: "বিদ্যমান ব্যক্তি",
        ansar_id: "EXISTING_01",
      },
    ];

    const context: ValidationContext = {
      designations: activeDesignations,
      existingAnsarIds: new Set(["EXISTING_01"]),
    };

    const result = validateImportRows(rawRows, standardMapping, context);

    expect(result.summary.duplicateRows).toBe(1);
    expect(result.rows[0].validationState).toBe("duplicate");
    expect(
      result.rows[0].issues.some(
        (i) => i.code === "DUPLICATE_ANSAR_ID_IN_DATABASE"
      )
    ).toBe(true);
  });

  it("handles unknown designation with warning or invalid flag", () => {
    const rawRows = [
      {
        name: "রহিম",
        ansar_id: "001122",
        designation: "অজানা পদবি ৯৯",
      },
    ];

    const context: ValidationContext = {
      designations: activeDesignations,
      existingAnsarIds: new Set<string>(),
    };

    const result = validateImportRows(rawRows, standardMapping, context);

    expect(result.rows[0].validationState).toBe("warning");
    expect(result.rows[0].resolvedDesignationId).toBeNull();
    expect(
      result.rows[0].issues.some((i) => i.code === "UNKNOWN_DESIGNATION")
    ).toBe(true);
  });
});
