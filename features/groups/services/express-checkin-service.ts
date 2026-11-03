import { enToBnDigits } from "@/domain/reports/badge-type-mapper";
import { bnToEnDigits } from "@/domain/people/badge-sorter";

export interface GenerateBadgeSequenceParams {
  prefix: string;
  startNumber: number;
  count: number;
  skipNumbers?: number[];
  occupiedBadges?: Set<string>;
}

/**
 * Normalizes a badge string to its English-digit counterpart for collision comparison.
 */
export function normalizeBadgeForComparison(badge: string): string {
  return bnToEnDigits(badge.trim().toLowerCase());
}

/**
 * Builds a normalized lookup set of occupied badge numbers.
 */
export function buildNormalizedBadgeSet(occupied: Iterable<string>): Set<string> {
  const set = new Set<string>();
  for (const b of occupied) {
    if (b && b.trim()) {
      set.add(normalizeBadgeForComparison(b));
    }
  }
  return set;
}

/**
 * Generates a clean sequence of smart badge numbers:
 * - Detects Bengali digits in prefix to format output numbers in Bengali or English.
 * - Skips any numbers in the explicit `skipNumbers` list.
 * - Dynamically checks and excludes any badge that already exists in `occupiedBadges`.
 */
export function generateSmartBadgeSequence({
  prefix,
  startNumber,
  count,
  skipNumbers = [],
  occupiedBadges = new Set(),
}: GenerateBadgeSequenceParams): string[] {
  if (count <= 0) return [];

  const normalizedOccupied = buildNormalizedBadgeSet(occupiedBadges);
  const normalizedSkips = new Set(
    skipNumbers.map((n) => Number(bnToEnDigits(String(n))))
  );

  const isBengaliPrefix = /[০-৯]/.test(prefix);
  const results: string[] = [];
  let currentNum = Number(bnToEnDigits(String(startNumber))) || 1;

  // Safeguard against infinite loops: maximum 10,000 iterations
  let iterations = 0;
  const maxIterations = count * 20 + 1000;

  while (results.length < count && iterations < maxIterations) {
    iterations++;

    if (!normalizedSkips.has(currentNum)) {
      const numStr = isBengaliPrefix ? enToBnDigits(currentNum) : String(currentNum);
      const candidateBadge = `${prefix}${numStr}`;
      const normalizedCandidate = normalizeBadgeForComparison(candidateBadge);

      if (!normalizedOccupied.has(normalizedCandidate)) {
        results.push(candidateBadge);
      }
    }

    currentNum++;
  }

  return results;
}

/**
 * Parses freeform pasted text of badge numbers (separated by comma, newline, or whitespace).
 * Deduplicates and excludes already occupied badges.
 */
export function parsePastedBadgeList(
  text: string,
  occupiedBadges: Set<string> = new Set()
): string[] {
  if (!text || !text.trim()) return [];

  const normalizedOccupied = buildNormalizedBadgeSet(occupiedBadges);
  const tokens = text
    .split(/[\r\n,;\t\s]+/)
    .map((t) => t.trim())
    .filter((t) => t.length > 0);

  const seen = new Set<string>();
  const results: string[] = [];

  for (const token of tokens) {
    const normalized = normalizeBadgeForComparison(token);
    if (!seen.has(normalized) && !normalizedOccupied.has(normalized)) {
      seen.add(normalized);
      results.push(token);
    }
  }

  return results;
}
