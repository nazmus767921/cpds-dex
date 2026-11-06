import { describe, it, expect } from "vitest";
import {
  createPersonSchema,
  updatePersonSchema,
  peopleQuerySchema,
} from "@/features/people/schemas/people-schemas";

describe("People Validation Schemas", () => {
  it("validates a valid person and normalizes ansarId and codeNo to uppercase English alphanumeric", () => {
    const valid = {
      fullName: "মোঃ রফিকুল ইসলাম",
      ansarId: "ans-0012345",
      phone: "01700000000",
      codeNo: "c-0099",
      badgeNoOriginal: "১৬/২",
      fatherName: "আবদুর রহিম",
      motherName: "মোসাম্মৎ জমিলা খাতুন",
    };
    const parsed = createPersonSchema.parse(valid);
    expect(parsed.ansarId).toBe("ANS0012345");
    expect(parsed.phone).toBe("01700-000 000");
    expect(parsed.codeNo).toBe("C0099");
    expect(parsed.fullName).toBe("মোঃ রফিকুল ইসলাম");
    expect(parsed.badgeNoOriginal).toBe("১৬/২");
  });

  it("auto-formats Bengali numerals and lowercase letters in ansarId and codeNo", () => {
    const valid = {
      fullName: "মোঃ রফিকুল ইসলাম",
      ansarId: "acfd১২৩m",
      codeNo: "c১২৩",
    };
    const parsed = createPersonSchema.parse(valid);
    expect(parsed.ansarId).toBe("ACFD123M");
    expect(parsed.codeNo).toBe("C123");
  });

  it("fails if ansarId is missing or empty in manual entry", () => {
    const invalid = {
      fullName: "মোঃ রফিকুল ইসলাম",
      ansarId: "",
    };
    expect(() => createPersonSchema.parse(invalid)).toThrow(
      /আনসার আইডি আবশ্যক/
    );
  });

  it("fails if ansarId consists entirely of stripped characters", () => {
    const invalid = {
      fullName: "মোঃ রফিকুল ইসলাম",
      ansarId: "---",
    };
    expect(() => createPersonSchema.parse(invalid)).toThrow(
      /আনসার আইডি আবশ্যক/
    );
  });

  it("fails if fullName is too short", () => {
    const invalid = {
      fullName: "ক",
      ansarId: "12345",
    };
    expect(() => createPersonSchema.parse(invalid)).toThrow(
      /নাম কমপক্ষে ২ অক্ষরের হতে হবে/
    );
  });

  it("requires valid UUID id for updatePersonSchema", () => {
    const invalid = {
      id: "not-a-uuid",
      fullName: "মোঃ রফিকুল ইসলাম",
      ansarId: "12345",
    };
    expect(() => updatePersonSchema.parse(invalid)).toThrow();
  });

  it("parses query params with sensible defaults", () => {
    const parsed = peopleQuerySchema.parse({});
    expect(parsed.page).toBe(1);
    expect(parsed.pageSize).toBe(50);
    expect(parsed.sortBy).toBe("hierarchy");
    expect(parsed.sortOrder).toBe("asc");
    expect(parsed.status).toBe("active");
  });

  it("accepts custom pagination and status filter", () => {
    const parsed = peopleQuerySchema.parse({
      page: "2",
      pageSize: "25",
      status: "archived",
      search: "রফিক",
    });
    expect(parsed.page).toBe(2);
    expect(parsed.pageSize).toBe(25);
    expect(parsed.status).toBe("archived");
    expect(parsed.search).toBe("রফিক");
  });

  it("accepts new operational filter types", () => {
    const filters = ["all", "unassigned", "no-badge", "duplicate-badge", "archived"] as const;
    for (const filter of filters) {
      const parsed = peopleQuerySchema.parse({ filter });
      expect(parsed.filter).toBe(filter);
    }
  });

  it("accepts optional groupId in createPersonSchema", () => {
    const validWithGroup = {
      fullName: "মোঃ রফিকুল ইসলাম",
      ansarId: "ANS-0012345",
      groupId: "123e4567-e89b-12d3-a456-426614174000",
    };
    const parsed = createPersonSchema.parse(validWithGroup);
    expect(parsed.ansarId).toBe("ANS0012345");
    expect(parsed.groupId).toBe("123e4567-e89b-12d3-a456-426614174000");
  });
});
