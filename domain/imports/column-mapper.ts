export type TargetPersonField =
  | "name"
  | "ansar_id"
  | "code_no"
  | "phone"
  | "badge_no_original"
  | "father_name"
  | "mother_name"
  | "designation_name";

export type ColumnMapping = Record<TargetPersonField, string | null>;

export interface TargetFieldDefinition {
  field: TargetPersonField;
  label_bn: string;
  label_en: string;
  required: boolean;
  synonyms: RegExp[];
}

export const TARGET_FIELD_DEFINITIONS: TargetFieldDefinition[] = [
  {
    field: "name",
    label_bn: "নাম",
    label_en: "Name",
    required: true,
    synonyms: [
      /^(নাম|সম্পূর্ণ\s*নাম|ব্যক্তির\s*নাম)$/i,
      /^(name|full[_\s-]*name|person[_\s-]*name)$/i,
    ],
  },
  {
    field: "ansar_id",
    label_bn: "আইডি নং (আনসার আইডি)",
    label_en: "Ansar ID",
    required: true,
    synonyms: [
      /^(আইডি\s*নং|আইডি|আনসার\s*আইডি)$/i,
      /^(ansar[_\s-]*id|id[_\s-]*no|id)$/i,
    ],
  },
  {
    field: "code_no",
    label_bn: "কোড নং",
    label_en: "Code No",
    required: false,
    synonyms: [
      /^(কার্ড\s*নং|কোড\s*নং|কোড|কার্ড)$/i,
      /^(card[_\s-]*no|code[_\s-]*no|card|code)$/i,
    ],
  },
  {
    field: "phone",
    label_bn: "মোবাইল নং",
    label_en: "Phone No",
    required: false,
    synonyms: [
      /^(মোবাইল\s*নং|মোবাইল|ফোন|ফোন\s*নং|যোগাযোগ)$/i,
      /^(mobile[_\s-]*phone|mobile|phone[_\s-]*no|phone|contact)$/i,
    ],
  },
  {
    field: "badge_no_original",
    label_bn: "ব্যাজ নং",
    label_en: "Badge No",
    required: false,
    synonyms: [
      /^(ব্যাজ\s*নং|ব্যাজ)$/i,
      /^(badge[_\s-]*no|badge)$/i,
    ],
  },
  {
    field: "father_name",
    label_bn: "পিতার নাম",
    label_en: "Father's Name",
    required: false,
    synonyms: [
      /^(পিতা|পিতার\s*নাম)$/i,
      /^(father|father[_\s-]*name|father's\s*name)$/i,
    ],
  },
  {
    field: "mother_name",
    label_bn: "মাতার নাম",
    label_en: "Mother's Name",
    required: false,
    synonyms: [
      /^(মাতা|মাতার\s*নাম)$/i,
      /^(mother|mother[_\s-]*name|mother's\s*name)$/i,
    ],
  },
  {
    field: "designation_name",
    label_bn: "পদবি",
    label_en: "Designation",
    required: false,
    synonyms: [
      /^(পদবি|পদবী|পদবীর\s*নাম|পদবির\s*নাম)$/i,
      /^(designation|rank|role|position)$/i,
    ],
  },
];

export interface ColumnMappingResult {
  mapping: ColumnMapping;
  unmappedHeaders: string[];
  missingRequiredFields: TargetPersonField[];
}

export type MappedPersonPayload = Record<TargetPersonField, string>;

/**
 * Normalizes a header string for comparison.
 */
function normalizeHeader(header: string): string {
  return header.trim();
}

/**
 * Auto-detects column mapping by matching CSV headers against known synonyms.
 */
export function detectColumnMapping(headers: string[]): ColumnMappingResult {
  const mapping: ColumnMapping = {
    name: null,
    ansar_id: null,
    code_no: null,
    phone: null,
    badge_no_original: null,
    father_name: null,
    mother_name: null,
    designation_name: null,
  };

  const mappedHeaders = new Set<string>();

  for (const def of TARGET_FIELD_DEFINITIONS) {
    for (const rawHeader of headers) {
      if (mappedHeaders.has(rawHeader)) continue;

      const norm = normalizeHeader(rawHeader);
      const isMatch = def.synonyms.some((regex) => regex.test(norm));
      if (isMatch) {
        mapping[def.field] = rawHeader;
        mappedHeaders.add(rawHeader);
        break;
      }
    }
  }

  const unmappedHeaders = headers.filter((h) => !mappedHeaders.has(h));
  const missingRequiredFields = TARGET_FIELD_DEFINITIONS
    .filter((def) => def.required && mapping[def.field] === null)
    .map((def) => def.field);

  return {
    mapping,
    unmappedHeaders,
    missingRequiredFields,
  };
}

/**
 * Applies column mapping to a single raw CSV row to produce normalized string fields.
 */
export function applyColumnMapping(
  rawRow: Record<string, string>,
  mapping: ColumnMapping
): MappedPersonPayload {
  const result: Partial<MappedPersonPayload> = {};

  for (const def of TARGET_FIELD_DEFINITIONS) {
    const fieldName = def.field;
    const mappedHeader = mapping[fieldName];
    const value = mappedHeader && rawRow[mappedHeader] !== undefined
      ? String(rawRow[mappedHeader]).trim()
      : "";
    result[fieldName] = value;
  }

  return result as MappedPersonPayload;
}
