const BN_TO_EN_DIGIT_MAP: Record<string, string> = {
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
 * Normalizes Bengali digits to ASCII English digits.
 */
export function bnToEnDigits(str: string): string {
  return str.replace(/[০-৯]/g, (digit) => BN_TO_EN_DIGIT_MAP[digit] ?? digit);
}

/**
 * Formats a Bangladeshi mobile number into the standardized format:
 * "01794-799 114" (5 digits, hyphen, 3 digits, space, 3 digits).
 *
 * Handles:
 * - Real-time progressive typing (formats smoothly as user types)
 * - Country code prefixes: +880 or 880
 * - Bengali numeral inputs
 * - Non-numeric separators and spaces
 */
export function formatBangladeshiPhone(raw: string | null | undefined): string {
  if (!raw) return "";

  // 1. Convert Bengali numerals to English
  const normalized = bnToEnDigits(raw.trim());

  // 2. Extract digits only
  let digits = normalized.replace(/\D/g, "");

  if (!digits) return "";

  // 3. Strip international prefix (880... -> 0...)
  if (digits.startsWith("880") && digits.length > 3) {
    digits = digits.slice(2); // Keep '0' + remaining
  } else if (digits.startsWith("88") && digits.length >= 12) {
    digits = digits.slice(2);
  }

  // 4. If phone number does not start with 0, add a zero at the start
  if (!digits.startsWith("0")) {
    digits = "0" + digits;
  }

  // 5. Cap at maximum 11 digits
  digits = digits.slice(0, 11);

  // 5. Progressive formatting
  if (digits.length <= 5) {
    return digits;
  }

  if (digits.length <= 8) {
    return `${digits.slice(0, 5)}-${digits.slice(5)}`;
  }

  return `${digits.slice(0, 5)}-${digits.slice(5, 8)} ${digits.slice(8)}`;
}
