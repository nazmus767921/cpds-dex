const BN_DIGIT_MAP: Record<string, string> = {
  "০": "0",
  "১": "1",
  "২": "2",
  "৩": "3",
  "৪": "4",
  "৫": "5",
  "৬": "6",
  "৭": "7",
  "৮": "8",
  "৯": "9",
};

/**
 * Converts Bengali numeral characters (০-৯) to English ASCII digits (0-9).
 * Non-Bengali characters remain unchanged.
 */
export function bnToEnDigits(str: string): string {
  return str.replace(/[০-৯]/g, (digit) => BN_DIGIT_MAP[digit] ?? digit);
}

const PAD_LENGTH = 8;
const EMPTY_SENTINEL = "~";

/**
 * Computes a deterministic sort key from a badge number.
 * Translates Bengali numerals to English and zero-pads numeric chunks,
 * ensuring natural sort order (e.g. "১৬/২" < "১৬/১০").
 * Empty or null badge numbers return a high sentinel value ("~") that sorts last.
 */
export function computeBadgeSortKey(
  badgeNo: string | null | undefined
): string {
  if (!badgeNo || typeof badgeNo !== "string") {
    return EMPTY_SENTINEL;
  }

  const trimmed = badgeNo.trim();
  if (trimmed.length === 0) {
    return EMPTY_SENTINEL;
  }

  const normalized = bnToEnDigits(trimmed);

  // Split into chunks of contiguous digits and non-digits
  const tokens = normalized.match(/\d+|\D+/g);
  if (!tokens) {
    return EMPTY_SENTINEL;
  }

  return tokens
    .map((token) => {
      if (/^\d+$/.test(token)) {
        return token.padStart(PAD_LENGTH, "0");
      }
      return token.toLowerCase();
    })
    .join(":");
}

/**
 * Compares two badge numbers using natural ordering.
 * Bengali numerals, slash notation, and ASCII numerals are sorted naturally.
 * Null, undefined, and empty badge numbers are placed at the end.
 */
export function compareBadgeNumbers(
  a: string | null | undefined,
  b: string | null | undefined
): number {
  const isAEmpty = !a || typeof a !== "string" || a.trim().length === 0;
  const isBEmpty = !b || typeof b !== "string" || b.trim().length === 0;

  if (isAEmpty && isBEmpty) {
    return 0;
  }
  if (isAEmpty) {
    return 1;
  }
  if (isBEmpty) {
    return -1;
  }

  const keyA = computeBadgeSortKey(a);
  const keyB = computeBadgeSortKey(b);

  return keyA.localeCompare(keyB);
}
