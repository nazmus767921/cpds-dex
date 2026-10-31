import { describe, expect, it } from "vitest";
import {
  applyColumnMapping,
  detectColumnMapping,
  type ColumnMapping,
} from "@/domain/imports/column-mapper";

describe("domain/imports/column-mapper", () => {
  it("auto-detects standard Bengali column headers", () => {
    const headers = [
      "ক্রমিক",
      "নাম",
      "আইডি নং",
      "কার্ড নং",
      "মোবাইল নং",
      "ব্যাজ নং",
      "পিতার নাম",
      "মাতার নাম",
      "পদবি",
    ];

    const result = detectColumnMapping(headers);

    expect(result.mapping.name).toBe("নাম");
    expect(result.mapping.ansar_id).toBe("আইডি নং");
    expect(result.mapping.code_no).toBe("কার্ড নং");
    expect(result.mapping.phone).toBe("মোবাইল নং");
    expect(result.mapping.badge_no_original).toBe("ব্যাজ নং");
    expect(result.mapping.father_name).toBe("পিতার নাম");
    expect(result.mapping.mother_name).toBe("মাতার নাম");
    expect(result.mapping.designation_name).toBe("পদবি");

    expect(result.unmappedHeaders).toEqual(["ক্রমিক"]);
    expect(result.missingRequiredFields).toEqual([]);
  });

  it("auto-detects standard English column headers", () => {
    const headers = [
      "Full Name",
      "Ansar_ID",
      "Phone",
      "Badge No",
      "Designation",
      "Father Name",
      "Mother Name",
      "Card No",
    ];

    const result = detectColumnMapping(headers);

    expect(result.mapping.name).toBe("Full Name");
    expect(result.mapping.ansar_id).toBe("Ansar_ID");
    expect(result.mapping.phone).toBe("Phone");
    expect(result.mapping.badge_no_original).toBe("Badge No");
    expect(result.mapping.designation_name).toBe("Designation");
    expect(result.missingRequiredFields).toEqual([]);
  });

  it("identifies missing required fields", () => {
    const headers = ["নাম", "মোবাইল"];
    const result = detectColumnMapping(headers);

    expect(result.mapping.name).toBe("নাম");
    expect(result.mapping.ansar_id).toBeNull();
    expect(result.missingRequiredFields).toContain("ansar_id");
  });

  it("correctly applies mapping to transform raw row to mapped payload", () => {
    const mapping: ColumnMapping = {
      name: "কাস্টম নাম",
      ansar_id: "আইডি",
      code_no: null,
      phone: "মোবাইল",
      badge_no_original: "ব্যাজ",
      father_name: null,
      mother_name: null,
      designation_name: "পদবি",
    };

    const rawRow = {
      "কাস্টম নাম": "আব্দুল করিম",
      আইডি: "009988",
      মোবাইল: "01700112233",
      ব্যাজ: "১৬/২",
      পদবি: "সহকারী উপ-প্রধান - ১",
      অন্যান্য: "কিছু তথ্য",
    };

    const mapped = applyColumnMapping(rawRow, mapping);

    expect(mapped).toEqual({
      name: "আব্দুল করিম",
      ansar_id: "009988",
      phone: "01700112233",
      badge_no_original: "১৬/২",
      designation_name: "সহকারী উপ-প্রধান - ১",
      code_no: "",
      father_name: "",
      mother_name: "",
    });
  });
});
