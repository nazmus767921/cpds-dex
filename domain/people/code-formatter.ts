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
 * Normalizes an identifier string (such as Ansar ID or Code No) to strict English alphanumeric uppercase format:
 * 1. Converts Bengali digits (০-৯) to ASCII digits (0-9).
 * 2. Converts lowercase English letters (a-z) to uppercase (A-Z).
 * 3. Strips all characters outside [A-Z0-9] (including spaces, hyphens, slashes, punctuation, and Bengali alphabetic letters).
 *
 * Examples:
 * - "ACFD১২৩M" -> "ACFD123M"
 * - "acfd১২৩m" -> "ACFD123M"
 * - "ans-00123" -> "ANS00123"
 * - " কখ১২৩ " -> "123"
 */
export function formatAlphanumericCode(val: string): string {
  if (!val) return "";
  return val
    .replace(/[০-৯]/g, (ch) => BN_DIGIT_MAP[ch] ?? ch)
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, "");
}

/**
 * Normalizes an identifier or returns null if the formatted value is empty.
 */
export function normalizeAlphanumericCodeOrNull(
  val: string | null | undefined
): string | null {
  if (!val) return null;
  const formatted = formatAlphanumericCode(val);
  return formatted.length > 0 ? formatted : null;
}
