import { describe, it, expect } from "vitest";
import {
  formatAlphanumericCode,
  normalizeAlphanumericCodeOrNull,
} from "@/domain/people/code-formatter";

describe("code-formatter", () => {
  describe("formatAlphanumericCode", () => {
    it("converts mixed lowercase letters and Bengali numerals to uppercase English alphanumeric", () => {
      expect(formatAlphanumericCode("ACFD১২৩M")).toBe("ACFD123M");
      expect(formatAlphanumericCode("acfd১২৩m")).toBe("ACFD123M");
    });

    it("converts all Bengali numerals ০-৯ to 0-9", () => {
      expect(formatAlphanumericCode("০১২৩৪৫৬৭৮৯")).toBe("0123456789");
    });

    it("strips hyphens, slashes, spaces, and punctuation", () => {
      expect(formatAlphanumericCode("ANS-00123")).toBe("ANS00123");
      expect(formatAlphanumericCode("C / 01 # 9")).toBe("C019");
      expect(formatAlphanumericCode("  ANS 999  ")).toBe("ANS999");
    });

    it("strips Bengali alphabet characters and other non-ASCII characters", () => {
      expect(formatAlphanumericCode("আনসার১২৩")).toBe("123");
      expect(formatAlphanumericCode("কোডAB১২")).toBe("AB12");
      expect(formatAlphanumericCode("ACFD-১২৩-M@!")).toBe("ACFD123M");
    });

    it("handles empty or blank strings", () => {
      expect(formatAlphanumericCode("")).toBe("");
      expect(formatAlphanumericCode("   ")).toBe("");
      expect(formatAlphanumericCode("---")).toBe("");
    });
  });

  describe("normalizeAlphanumericCodeOrNull", () => {
    it("returns formatted code when valid characters are present", () => {
      expect(normalizeAlphanumericCodeOrNull("acfd১২৩m")).toBe("ACFD123M");
      expect(normalizeAlphanumericCodeOrNull("  123 ")).toBe("123");
    });

    it("returns null for null, undefined, empty, or strings containing only stripped characters", () => {
      expect(normalizeAlphanumericCodeOrNull(null)).toBeNull();
      expect(normalizeAlphanumericCodeOrNull(undefined)).toBeNull();
      expect(normalizeAlphanumericCodeOrNull("")).toBeNull();
      expect(normalizeAlphanumericCodeOrNull("   ")).toBeNull();
      expect(normalizeAlphanumericCodeOrNull("---")).toBeNull();
      expect(normalizeAlphanumericCodeOrNull("বাংলা")).toBeNull();
    });
  });
});
