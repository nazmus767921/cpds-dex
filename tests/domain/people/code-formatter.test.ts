import { describe, it, expect } from "vitest";
import {
  formatAlphanumericCode,
  getLatinCodeCharFromKeyEvent,
  normalizeAlphanumericCodeOrNull,
  transliterateBanglaCodeInput,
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

  describe("transliterateBanglaCodeInput", () => {
    it("transliterates Avro/Borno phonetic Bangla letters and digits into uppercase English codes", () => {
      expect(transliterateBanglaCodeInput("আবচদ")).toBe("ABCD");
      expect(transliterateBanglaCodeInput("আবচদ১২৩")).toBe("ABCD123");
      expect(transliterateBanglaCodeInput("আর্ফদ১২৩৪৫")).toBe("ARFD12345");
      expect(transliterateBanglaCodeInput("আচফদ১২৩ম")).toBe("ACFD123M");
      expect(transliterateBanglaCodeInput("আনস১২৩")).toBe("ANS123");
      expect(transliterateBanglaCodeInput("অবচদ৯৯")).toBe("OBCD99");
    });

    it("handles phonetic digraphs, conjuncts, and special letters (X, Y, Z, CH, KH, SH, NG)", () => {
      expect(transliterateBanglaCodeInput("ছ৯৯")).toBe("CH99");
      expect(transliterateBanglaCodeInput("খ১২")).toBe("KH12");
      expect(transliterateBanglaCodeInput("ঘ৩৪")).toBe("GH34");
      expect(transliterateBanglaCodeInput("থ৫৬")).toBe("TH56");
      expect(transliterateBanglaCodeInput("ধ৭৮")).toBe("DH78");
      expect(transliterateBanglaCodeInput("শ০১")).toBe("SH01");
      expect(transliterateBanglaCodeInput("ং২২")).toBe("NG22");
      expect(transliterateBanglaCodeInput("এক্স১০")).toBe("X10");
      expect(transliterateBanglaCodeInput("আক্স১০")).toBe("AX10");
      expect(transliterateBanglaCodeInput("য৯৯")).toBe("Z99");
      expect(transliterateBanglaCodeInput("য়৯৯")).toBe("Y99");
      expect(transliterateBanglaCodeInput("ব্য০১")).toBe("BY01");
    });

    it("handles mixed English, Bangla, punctuation, and decomposed Unicode (NFD)", () => {
      expect(transliterateBanglaCodeInput("acfd-১২৩m")).toBe("ACFD123M");
      expect(transliterateBanglaCodeInput("AB-চদ 09")).toBe("ABCD09");
      // Decomposed য় (\u09AF\u09BC) and ড় (\u09A1\u09BC)
      expect(transliterateBanglaCodeInput("\u09AF\u09BC\u09A1\u09BC১২")).toBe("YR12");
      expect(transliterateBanglaCodeInput("")).toBe("");
      expect(transliterateBanglaCodeInput("   ---   ")).toBe("");
    });
  });

  describe("getLatinCodeCharFromKeyEvent", () => {
    it("extracts physical A-Z and 0-9 when OS Bangla keyboard/IME outputs non-matching key", () => {
      expect(getLatinCodeCharFromKeyEvent({ code: "KeyA", key: "া" })).toBe("A");
      expect(getLatinCodeCharFromKeyEvent({ code: "KeyB", key: "ব" })).toBe("B");
      expect(getLatinCodeCharFromKeyEvent({ code: "KeyD", key: "Process" })).toBe("D");
      expect(getLatinCodeCharFromKeyEvent({ code: "Digit5", key: "৫" })).toBe("5");
      expect(getLatinCodeCharFromKeyEvent({ code: "Numpad3", key: "৩" })).toBe("3");
    });

    it("returns null when keyboard is already emitting matching ASCII characters", () => {
      expect(getLatinCodeCharFromKeyEvent({ code: "KeyA", key: "a" })).toBeNull();
      expect(getLatinCodeCharFromKeyEvent({ code: "KeyA", key: "A" })).toBeNull();
      expect(getLatinCodeCharFromKeyEvent({ code: "Digit5", key: "5" })).toBeNull();
      expect(getLatinCodeCharFromKeyEvent({ code: "Numpad3", key: "3" })).toBeNull();
    });

    it("returns null for modifier shortcuts and navigation/control keys", () => {
      expect(
        getLatinCodeCharFromKeyEvent({ code: "KeyC", key: "Process", ctrlKey: true })
      ).toBeNull();
      expect(
        getLatinCodeCharFromKeyEvent({ code: "KeyV", key: "Process", metaKey: true })
      ).toBeNull();
      expect(
        getLatinCodeCharFromKeyEvent({ code: "KeyA", key: "Process", altKey: true })
      ).toBeNull();
      expect(getLatinCodeCharFromKeyEvent({ code: "Enter", key: "Enter" })).toBeNull();
      expect(getLatinCodeCharFromKeyEvent({ code: "Escape", key: "Escape" })).toBeNull();
      expect(getLatinCodeCharFromKeyEvent({ code: "Backspace", key: "Backspace" })).toBeNull();
      expect(getLatinCodeCharFromKeyEvent({ code: "Tab", key: "Tab" })).toBeNull();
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
