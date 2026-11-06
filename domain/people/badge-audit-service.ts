import { enToBnDigits } from "@/domain/reports/badge-type-mapper";
import { bnToEnDigits } from "@/domain/people/badge-sorter";

export interface PersonBadgeItem {
  badgeNoOriginal?: string | null;
}

export interface MissingBadgeRange {
  start: number;
  end: number;
  count: number;
  labelBn: string;
}

export interface BadgeAuditResult {
  prefix: string;
  availablePrefixes: string[];
  maxBadgeNumber: number;
  maxBadgeNumberBn: string;
  assignedCount: number;
  assignedCountBn: string;
  missingCount: number;
  missingCountBn: string;
  coverageRate: number;
  missingNumbers: number[];
  missingBadgesBn: string[];
  missingRanges: MissingBadgeRange[];
}

/**
 * Extracts the prefix prefix from a badge string (e.g. "১৬/২৫" -> "১৬/", "16-5" -> "16-").
 */
export function extractBadgePrefix(badge: string): string | null {
  const clean = badge.trim();
  if (!clean) return null;
  const match = clean.match(/^(.+?\/|\D+-?)/);
  if (match && match[0]) {
    return match[0];
  }
  return null;
}

/**
 * Pure domain service to compute badge sequence coverage and detect missing gaps
 * in the continuous number range [1..maxBadgeNumber] for a given prefix.
 */
export function computeBadgeAuditStats(
  people: PersonBadgeItem[],
  targetPrefix?: string
): BadgeAuditResult {
  // 1. Collect all distinct prefixes across active personnel
  const prefixFrequency = new Map<string, number>();

  for (const p of people) {
    if (!p.badgeNoOriginal) continue;
    const pfx = extractBadgePrefix(p.badgeNoOriginal);
    if (pfx) {
      prefixFrequency.set(pfx, (prefixFrequency.get(pfx) ?? 0) + 1);
    }
  }

  const availablePrefixes = Array.from(prefixFrequency.keys()).sort((a, b) => {
    return (prefixFrequency.get(b) ?? 0) - (prefixFrequency.get(a) ?? 0);
  });

  // 2. Determine active prefix
  let activePrefix = targetPrefix?.trim() || "";
  if (!activePrefix) {
    activePrefix = availablePrefixes[0] || "১৬/";
  }

  const normalizedActivePrefix = bnToEnDigits(activePrefix).toLowerCase();
  const isBengaliDisplayPrefix = /[০-৯]/.test(activePrefix) || !/[0-9]/.test(activePrefix);
  const displayPrefix = isBengaliDisplayPrefix
    ? activePrefix
    : enToBnDigits(activePrefix);

  // 3. Find all occupied numeric suffixes for this prefix
  const occupiedNumbers = new Set<number>();

  for (const p of people) {
    if (!p.badgeNoOriginal) continue;
    const raw = p.badgeNoOriginal.trim();
    const normalizedRaw = bnToEnDigits(raw).toLowerCase();

    if (normalizedRaw.startsWith(normalizedActivePrefix)) {
      const suffix = normalizedRaw.slice(normalizedActivePrefix.length).trim();
      const num = parseInt(suffix, 10);
      if (!isNaN(num) && num > 0) {
        occupiedNumbers.add(num);
      }
    }
  }

  const assignedCount = occupiedNumbers.size;

  if (assignedCount === 0) {
    return {
      prefix: activePrefix,
      availablePrefixes,
      maxBadgeNumber: 0,
      maxBadgeNumberBn: "০",
      assignedCount: 0,
      assignedCountBn: "০",
      missingCount: 0,
      missingCountBn: "০",
      coverageRate: 100,
      missingNumbers: [],
      missingBadgesBn: [],
      missingRanges: [],
    };
  }

  const maxBadgeNumber = Math.max(...Array.from(occupiedNumbers));

  // 4. Find all missing numbers in [1..maxBadgeNumber]
  const missingNumbers: number[] = [];
  const missingBadgesBn: string[] = [];

  for (let i = 1; i <= maxBadgeNumber; i++) {
    if (!occupiedNumbers.has(i)) {
      missingNumbers.push(i);
      missingBadgesBn.push(`${displayPrefix}${enToBnDigits(i)}`);
    }
  }

  // 5. Group missing numbers into consecutive ranges
  const missingRanges: MissingBadgeRange[] = [];
  if (missingNumbers.length > 0) {
    let rangeStart = missingNumbers[0];
    let prev = missingNumbers[0];

    for (let i = 1; i < missingNumbers.length; i++) {
      const current = missingNumbers[i];
      if (current === prev + 1) {
        prev = current;
      } else {
        const count = prev - rangeStart + 1;
        const labelBn =
          count === 1
            ? `${displayPrefix}${enToBnDigits(rangeStart)}`
            : `${displayPrefix}${enToBnDigits(rangeStart)} – ${displayPrefix}${enToBnDigits(prev)} (${enToBnDigits(count)}টি)`;
        missingRanges.push({
          start: rangeStart,
          end: prev,
          count,
          labelBn,
        });
        rangeStart = current;
        prev = current;
      }
    }

    const count = prev - rangeStart + 1;
    const labelBn =
      count === 1
        ? `${displayPrefix}${enToBnDigits(rangeStart)}`
        : `${displayPrefix}${enToBnDigits(rangeStart)} – ${displayPrefix}${enToBnDigits(prev)} (${enToBnDigits(count)}টি)`;
    missingRanges.push({
      start: rangeStart,
      end: prev,
      count,
      labelBn,
    });
  }

  const missingCount = missingNumbers.length;
  const coverageRate = Math.round((assignedCount / maxBadgeNumber) * 100);

  return {
    prefix: activePrefix,
    availablePrefixes,
    maxBadgeNumber,
    maxBadgeNumberBn: enToBnDigits(maxBadgeNumber),
    assignedCount,
    assignedCountBn: enToBnDigits(assignedCount),
    missingCount,
    missingCountBn: enToBnDigits(missingCount),
    coverageRate,
    missingNumbers,
    missingBadgesBn,
    missingRanges,
  };
}
