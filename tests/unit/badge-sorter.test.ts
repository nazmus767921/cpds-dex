import { describe, it, expect } from "vitest";
import {
  computeBadgeSortKey,
  compareBadgeNumbers,
  bnToEnDigits,
} from "@/domain/people/badge-sorter";

describe("Natural Badge Sorter", () => {
  it("converts Bengali digits to English digits", () => {
    expect(bnToEnDigits("০১২৩৪৫৬৭৮৯")).toBe("0123456789");
    expect(bnToEnDigits("১৬/২")).toBe("16/2");
    expect(bnToEnDigits("ABC-৭")).toBe("ABC-7");
  });

  it("sorts Bengali slash numbers naturally (১৬/২ before ১৬/১০)", () => {
    const list = ["১৬/১০", "১৬/২", "১/১", "১৬/১"];
    const sorted = [...list].sort(compareBadgeNumbers);
    expect(sorted).toEqual(["১/১", "১৬/১", "১৬/২", "১৬/১০"]);
  });

  it("sorts ASCII numbers naturally (16/2 before 16/10)", () => {
    const list = ["16/10", "16/2", "1/1", "16/1"];
    const sorted = [...list].sort(compareBadgeNumbers);
    expect(sorted).toEqual(["1/1", "16/1", "16/2", "16/10"]);
  });

  it("sorts single numbers naturally (১, ২, ১০)", () => {
    const list = ["১০", "১", "২"];
    const sorted = [...list].sort(compareBadgeNumbers);
    expect(sorted).toEqual(["১", "২", "১০"]);
  });

  it("sorts null/empty badge numbers to the end", () => {
    const list = ["১৬/১", "", null, "১/১", undefined];
    const sorted = [...list].sort(compareBadgeNumbers);
    expect(sorted).toEqual(["১/১", "১৬/১", "", null, undefined]);
  });

  it("computes deterministic sort keys", () => {
    const key1 = computeBadgeSortKey("১৬/২");
    const key2 = computeBadgeSortKey("১৬/১০");
    expect(key1 < key2).toBe(true);

    const keyEmpty = computeBadgeSortKey("");
    const keyNull = computeBadgeSortKey(null);
    expect(keyEmpty).toBe(keyNull);
    expect(key1 < keyEmpty).toBe(true);
  });
});
