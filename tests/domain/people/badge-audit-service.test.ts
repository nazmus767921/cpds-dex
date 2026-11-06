import { describe, it, expect } from "vitest";
import {
  computeBadgeAuditStats,
  type PersonBadgeItem,
} from "@/domain/people/badge-audit-service";

describe("Badge Audit & Sequence Gap Engine", () => {
  it("returns zero metrics when no personnel or no badges exist", () => {
    const people: PersonBadgeItem[] = [
      { badgeNoOriginal: null },
      { badgeNoOriginal: "" },
      { badgeNoOriginal: "   " },
    ];

    const result = computeBadgeAuditStats(people, "১৬/");

    expect(result.prefix).toBe("১৬/");
    expect(result.maxBadgeNumber).toBe(0);
    expect(result.assignedCount).toBe(0);
    expect(result.missingCount).toBe(0);
    expect(result.missingNumbers).toEqual([]);
    expect(result.missingRanges).toEqual([]);
  });

  it("detects gaps in a sequence from 1 to max badge number", () => {
    // Badges assigned: 16/1, 16/2, 16/4, 16/7
    // Max is 7. Missing are: 3, 5, 6
    const people: PersonBadgeItem[] = [
      { badgeNoOriginal: "১৬/১" },
      { badgeNoOriginal: "১৬/২" },
      { badgeNoOriginal: "১৬/৪" },
      { badgeNoOriginal: "১৬/৭" },
    ];

    const result = computeBadgeAuditStats(people, "১৬/");

    expect(result.maxBadgeNumber).toBe(7);
    expect(result.assignedCount).toBe(4);
    expect(result.missingCount).toBe(3);
    expect(result.missingNumbers).toEqual([3, 5, 6]);
    expect(result.missingBadgesBn).toEqual(["১৬/৩", "১৬/৫", "১৬/৬"]);

    // Consecutive ranges: 3 (single) and 5-6 (range of 2)
    expect(result.missingRanges).toHaveLength(2);
    expect(result.missingRanges[0]).toEqual({
      start: 3,
      end: 3,
      count: 1,
      labelBn: "১৬/৩",
    });
    expect(result.missingRanges[1]).toEqual({
      start: 5,
      end: 6,
      count: 2,
      labelBn: "১৬/৫ – ১৬/৬ (২টি)",
    });
  });

  it("handles missing starting from 1 when first badge assigned is greater than 1", () => {
    const people: PersonBadgeItem[] = [
      { badgeNoOriginal: "16/3" },
      { badgeNoOriginal: "16/4" },
    ];

    const result = computeBadgeAuditStats(people, "16/");

    expect(result.maxBadgeNumber).toBe(4);
    expect(result.assignedCount).toBe(2);
    expect(result.missingCount).toBe(2);
    expect(result.missingNumbers).toEqual([1, 2]);
    expect(result.missingRanges[0]).toEqual({
      start: 1,
      end: 2,
      count: 2,
      labelBn: "১৬/১ – ১৬/২ (২টি)",
    });
  });

  it("handles perfect contiguous sequence with 0 missing", () => {
    const people: PersonBadgeItem[] = [
      { badgeNoOriginal: "১৬/১" },
      { badgeNoOriginal: "১৬/২" },
      { badgeNoOriginal: "১৬/৩" },
    ];

    const result = computeBadgeAuditStats(people, "১৬/");

    expect(result.maxBadgeNumber).toBe(3);
    expect(result.assignedCount).toBe(3);
    expect(result.missingCount).toBe(0);
    expect(result.missingNumbers).toEqual([]);
    expect(result.missingRanges).toEqual([]);
    expect(result.coverageRate).toBe(100);
  });

  it("auto-detects distinct prefixes across all active personnel", () => {
    const people: PersonBadgeItem[] = [
      { badgeNoOriginal: "১৬/১" },
      { badgeNoOriginal: "১৬/২" },
      { badgeNoOriginal: "১৭/১" },
      { badgeNoOriginal: "ডেস্ক-৫" },
    ];

    const result = computeBadgeAuditStats(people);
    expect(result.availablePrefixes).toContain("১৬/");
    expect(result.availablePrefixes).toContain("১৭/");
  });
});
