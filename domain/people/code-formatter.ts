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
 * Multi-character Bengali sequences checked before single-character mapping
 * (after NFC normalization). Ordered longest-first.
 */
const BN_MULTI_CHAR_MAP: ReadonlyArray<readonly [string, string]> = [
  ["এক্স", "X"], // Avro Phonetic: 'x' at word start
  ["ক্ষ", "X"],
  ["ক্স", "X"], // Avro Phonetic: 'x' after letter
  ["ঞ্ছ", "NCH"],
  ["ঞ্জ", "NJ"],
  ["ঞ্চ", "NC"],
  ["জ্ঞ", "GG"],
  ["\u09CD\u09AF", "Y"], // ্য — Avro Phonetic: 'y' after consonant (ya-phala)
  ["\u09AF\u09BC", "Y"], // য় (NFC-excluded composition: য + nukta)
  ["\u09A1\u09BC", "R"], // ড় (NFC-excluded composition: ড + nukta)
  ["\u09A2\u09BC", "RH"], // ঢ় (NFC-excluded composition: ঢ + nukta)
];

/**
 * Single-character Bengali -> Latin uppercase mapping for phonetic / Unicode
 * Bangla keyboards (Avro Phonetic, Borno Phonetic / Khipro, mobile keyboards)
 * when an operator types an English alphanumeric ID/Code without switching layouts.
 */
const BN_SINGLE_CHAR_MAP: Record<string, string> = {
  ...BN_DIGIT_MAP,
  // Vowels (independent & dependent kar)
  "অ": "O",
  "আ": "A",
  "া": "A",
  "ই": "I",
  "ঈ": "I",
  "ি": "I",
  "ী": "I",
  "উ": "U",
  "ঊ": "U",
  "ু": "U",
  "ূ": "U",
  "ঋ": "RI",
  "ৃ": "RI",
  "এ": "E",
  "ে": "E",
  "ঐ": "OI",
  "ৈ": "OI",
  "ও": "O",
  "ো": "O",
  "ঔ": "OU",
  "ৌ": "OU",
  // Consonants
  "ক": "K",
  "খ": "KH",
  "গ": "G",
  "ঘ": "GH",
  "ঙ": "NG",
  "ং": "NG",
  "চ": "C",
  "ছ": "CH",
  "জ": "J",
  "ঝ": "JH",
  "ঞ": "N",
  "ট": "T",
  "ঠ": "TH",
  "ড": "D",
  "ঢ": "DH",
  "ণ": "N",
  "ত": "T",
  "থ": "TH",
  "দ": "D",
  "ধ": "DH",
  "ন": "N",
  "প": "P",
  "ফ": "F",
  "ব": "B",
  "ভ": "V",
  "ম": "M",
  "য": "Z",
  "র": "R",
  "ল": "L",
  "শ": "SH",
  "ষ": "SH",
  "স": "S",
  "হ": "H",
  "ড়": "R",
  "ঢ়": "RH",
  "য়": "Y",
  "ৎ": "T",
  // Hasanta / virama & modifiers are stripped so conjuncts/reph (e.g. র্ফ -> RF) resolve cleanly
  "্": "",
  "ঃ": "",
  "ঁ": "",
  "়": "",
};

/**
 * Normalizes an identifier string (such as Ansar ID or Code No) to strict English alphanumeric uppercase format:
 * 1. Converts Bengali digits (০-৯) to ASCII digits (0-9).
 * 2. Converts lowercase English letters (a-z) to uppercase (A-Z).
 * 3. Strips all characters outside [A-Z0-9] (including spaces, hyphens, slashes, punctuation, and Bengali alphabetic letters).
 *
 * Used for server-side validation and CSV/Excel imports where Bengali label words
 * (e.g. "আনসার১২৩" -> "123", "কোডAB১২" -> "AB12") should be stripped.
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
 * Interactive UI input normalizer for Ansar ID and Code No fields.
 * Converts Bangla keyboard output (Avro Phonetic, Borno Phonetic / Khipro,
 * Windows Unicode, mobile Bangla keyboards) into strict uppercase English [A-Z0-9].
 *
 * Examples:
 * - "আবচদ১২৩" -> "ABCD123"
 * - "আর্ফদ১২৩৪৫" -> "ARFD12345"
 * - "আচফদ১২৩ম" -> "ACFD123M"
 * - "acfd-১২৩m" -> "ACFD123M"
 */
export function transliterateBanglaCodeInput(val: string): string {
  if (!val) return "";

  const normalized = val.normalize("NFC");
  let out = "";
  let i = 0;

  while (i < normalized.length) {
    let matchedMulti = false;
    for (const [seq, latin] of BN_MULTI_CHAR_MAP) {
      if (normalized.startsWith(seq, i)) {
        out += latin;
        i += seq.length;
        matchedMulti = true;
        break;
      }
    }
    if (matchedMulti) continue;

    const ch = normalized[i];
    if (ch in BN_SINGLE_CHAR_MAP) {
      out += BN_SINGLE_CHAR_MAP[ch];
    } else if (
      (ch >= "A" && ch <= "Z") ||
      (ch >= "a" && ch <= "z") ||
      (ch >= "0" && ch <= "9")
    ) {
      out += ch.toUpperCase();
    }
    i += 1;
  }

  return out;
}

/**
 * Extracts the physical uppercase English letter (A-Z) or digit (0-9) from a
 * KeyboardEvent when an OS-level non-English keyboard layout / IME is active
 * (e.g. Windows built-in Bangla keyboard sending e.key === "Process" or a Bangla char).
 *
 * Returns null if:
 * - A modifier key (Ctrl, Meta, Alt) is held (preserves shortcuts)
 * - The key is not an alphanumeric key (preserves Enter, Escape, Tab, Backspace, arrows)
 * - The browser is already emitting the matching ASCII character (preserves native editing)
 */
export function getLatinCodeCharFromKeyEvent(event: {
  code?: string;
  key?: string;
  ctrlKey?: boolean;
  metaKey?: boolean;
  altKey?: boolean;
}): string | null {
  if (event.ctrlKey || event.metaKey || event.altKey) {
    return null;
  }

  const code = event.code ?? "";
  let expected: string | null = null;

  if (code.length === 4 && code.startsWith("Key")) {
    const letter = code[3];
    if (letter >= "A" && letter <= "Z") {
      expected = letter;
    }
  } else if (code.length === 6 && code.startsWith("Digit")) {
    const digit = code[5];
    if (digit >= "0" && digit <= "9") {
      expected = digit;
    }
  } else if (code.length === 7 && code.startsWith("Numpad")) {
    const digit = code[6];
    if (digit >= "0" && digit <= "9") {
      expected = digit;
    }
  }

  if (!expected) return null;

  const key = event.key ?? "";
  if (key.length === 1 && key.toUpperCase() === expected) {
    return null;
  }

  return expected;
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
