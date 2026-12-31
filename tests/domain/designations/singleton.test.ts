import { describe, it, expect } from "vitest";
import {
  isSingletonDesignationCategory,
  isDesignationOccupiedByOther,
  formatSingletonConflictErrorBn,
} from "@/domain/designations/singleton";
import { validateImportRows } from "@/domain/imports/row-validator";
import type { ColumnMapping } from "@/domain/imports/column-mapper";

describe("singleton designation helpers", () => {
  it("identifies deputy_head and assistant_deputy_head as singletons", () => {
    expect(isSingletonDesignationCategory("deputy_head")).toBe(true);
    expect(isSingletonDesignationCategory("assistant_deputy_head")).toBe(true);
    expect(isSingletonDesignationCategory("group_leader")).toBe(false);
    expect(isSingletonDesignationCategory("assistant_group_leader")).toBe(false);
    expect(isSingletonDesignationCategory(null)).toBe(false);
  });

  it("marks singleton designations occupied only by other people", () => {
    const des = { category: "deputy_head", activeHolderId: "person-1" };
    expect(isDesignationOccupiedByOther(des, null)).toBe(true);
    expect(isDesignationOccupiedByOther(des, "person-2")).toBe(true);
    expect(isDesignationOccupiedByOther(des, "person-1")).toBe(false);

    const groupLeader = { category: "group_leader", activeHolderId: "person-1" };
    expect(isDesignationOccupiedByOther(groupLeader, "person-2")).toBe(false);
  });

  it("formats conflict error naming designation and current holder", () => {
    const msg = formatSingletonConflictErrorBn("উপ-প্রধান", "মোঃ করিম");
    expect(msg).toContain("উপ-প্রধান");
    expect(msg).toContain("মোঃ করিম");
  });
});

describe("validateImportRows singleton enforcement", () => {
  const designations = [
    {
      id: "d-deputy",
      code: "deputy_head",
      name_bn: "উপ-প্রধান",
      category: "deputy_head",
      activeHolderName: "রহিম উদ্দিন",
    },
    {
      id: "d-ad1",
      code: "assistant_deputy_head_1",
      name_bn: "সহকারী উপ-প্রধান - ১",
      category: "assistant_deputy_head",
      activeHolderName: null,
    },
    {
      id: "d-gl",
      code: "group_leader",
      name_bn: "গ্রুপ লিডার",
      category: "group_leader",
      activeHolderName: null,
    },
  ];

  const mapping: ColumnMapping = {
    name: "name",
    ansar_id: "ansar_id",
    code_no: null,
    phone: null,
    badge_no_original: null,
    father_name: null,
    mother_name: null,
    designation_name: "designation",
  };

  it("flags error when importing a singleton already held in DB", () => {
    const result = validateImportRows(
      [{ name: "করিম", ansar_id: "A-101", designation: "উপ-প্রধান" }],
      mapping,
      { designations, existingAnsarIds: new Set() }
    );
    expect(result.rows[0].validationState).toBe("invalid");
    expect(result.rows[0].issues).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          code: "SINGLETON_DESIGNATION_ALREADY_OCCUPIED",
          severity: "error",
        }),
      ])
    );
  });

  it("flags second row when same vacant singleton appears twice in file", () => {
    const result = validateImportRows(
      [
        { name: "এক", ansar_id: "A-201", designation: "সহকারী উপ-প্রধান - ১" },
        { name: "দুই", ansar_id: "A-202", designation: "সহকারী উপ-প্রধান - ১" },
      ],
      mapping,
      { designations, existingAnsarIds: new Set() }
    );
    expect(result.rows[0].validationState).toBe("valid");
    expect(result.rows[1].validationState).toBe("invalid");
    expect(result.rows[1].issues).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          code: "DUPLICATE_SINGLETON_DESIGNATION_IN_FILE",
          severity: "error",
        }),
      ])
    );
  });

  it("allows multiple group_leader rows in the same file", () => {
    const result = validateImportRows(
      [
        { name: "এক", ansar_id: "A-301", designation: "গ্রুপ লিডার" },
        { name: "দুই", ansar_id: "A-302", designation: "গ্রুপ লিডার" },
      ],
      mapping,
      { designations, existingAnsarIds: new Set() }
    );
    expect(result.rows[0].validationState).toBe("valid");
    expect(result.rows[1].validationState).toBe("valid");
  });
});
