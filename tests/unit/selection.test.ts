import { describe, expect, it } from "vitest";
import {
  applySelectionOperation,
  computeRangeIds,
  computeShiftRangeIds,
  hasShiftKey,
  invertVisibleSelection,
  parseLocalizedPositiveInt,
} from "@/lib/selection";

describe("selection helpers", () => {
  const ids = ["a", "b", "c", "d", "e", "f", "g", "h", "i", "j"];

  describe("parseLocalizedPositiveInt", () => {
    it("parses English and Bengali positive integers", () => {
      expect(parseLocalizedPositiveInt("1")).toBe(1);
      expect(parseLocalizedPositiveInt(" 12 ")).toBe(12);
      expect(parseLocalizedPositiveInt("১")).toBe(1);
      expect(parseLocalizedPositiveInt("২৫")).toBe(25);
      expect(parseLocalizedPositiveInt("১0")).toBe(10);
    });

    it("rejects empty, zero, negative, and non-numeric values", () => {
      expect(parseLocalizedPositiveInt("")).toBeNull();
      expect(parseLocalizedPositiveInt("0")).toBeNull();
      expect(parseLocalizedPositiveInt("০")).toBeNull();
      expect(parseLocalizedPositiveInt("-3")).toBeNull();
      expect(parseLocalizedPositiveInt("1.5")).toBeNull();
      expect(parseLocalizedPositiveInt("abc")).toBeNull();
    });
  });

  describe("computeRangeIds", () => {
    it("selects an inclusive 1-based range", () => {
      expect(computeRangeIds(ids, 2, 5)).toEqual(["b", "c", "d", "e"]);
    });

    it("normalizes reversed ranges (from > to)", () => {
      expect(computeRangeIds(ids, 5, 2)).toEqual(["b", "c", "d", "e"]);
    });

    it("supports step intervals (every Nth row)", () => {
      expect(computeRangeIds(ids, 1, 10, 2)).toEqual(["a", "c", "e", "g", "i"]);
      expect(computeRangeIds(ids, 2, 8, 3)).toEqual(["b", "e", "h"]);
    });

    it("clamps out-of-bounds end values and returns empty for out-of-range start", () => {
      expect(computeRangeIds(ids, 8, 50)).toEqual(["h", "i", "j"]);
      expect(computeRangeIds(ids, 15, 20)).toEqual([]);
      expect(computeRangeIds([], 1, 5)).toEqual([]);
    });

    it("treats invalid step (< 1) as step 1", () => {
      expect(computeRangeIds(ids, 1, 3, 0)).toEqual(["a", "b", "c"]);
    });
  });

  describe("computeShiftRangeIds", () => {
    it("selects contiguous slice in either direction", () => {
      expect(computeShiftRangeIds(ids, 1, 4)).toEqual(["b", "c", "d", "e"]);
      expect(computeShiftRangeIds(ids, 4, 1)).toEqual(["b", "c", "d", "e"]);
    });

    it("clamps indices safely", () => {
      expect(computeShiftRangeIds(ids, -5, 2)).toEqual(["a", "b", "c"]);
      expect(computeShiftRangeIds(ids, 8, 99)).toEqual(["i", "j"]);
      expect(computeShiftRangeIds([], 0, 2)).toEqual([]);
    });
  });

  describe("applySelectionOperation", () => {
    it("adds without duplicates", () => {
      expect(applySelectionOperation(["a", "b"], ["b", "c"], "add")).toEqual([
        "a",
        "b",
        "c",
      ]);
    });

    it("replaces current selection", () => {
      expect(applySelectionOperation(["a", "b"], ["c", "d", "c"], "replace")).toEqual([
        "c",
        "d",
      ]);
    });

    it("removes target ids while preserving order", () => {
      expect(applySelectionOperation(["a", "b", "c", "d"], ["b", "d"], "remove")).toEqual([
        "a",
        "c",
      ]);
    });
  });

  describe("invertVisibleSelection", () => {
    it("inverts only visible ids and preserves off-screen selected ids", () => {
      const current = ["offscreen", "a", "c"];
      const visible = ["a", "b", "c", "d"];
      expect(invertVisibleSelection(current, visible)).toEqual([
        "offscreen",
        "b",
        "d",
      ]);
    });
  });

  describe("hasShiftKey", () => {
    it("detects shiftKey on event or nativeEvent", () => {
      expect(hasShiftKey(null)).toBe(false);
      expect(hasShiftKey({ shiftKey: false })).toBe(false);
      expect(hasShiftKey({ shiftKey: true })).toBe(true);
      expect(hasShiftKey({ nativeEvent: { shiftKey: true } })).toBe(true);
    });
  });
});
