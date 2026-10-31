import type { BadgeTypeColor } from "./types";

const EN_TO_BN_DIGIT_MAP: Record<string, string> = {
  "0": "০",
  "1": "১",
  "2": "২",
  "3": "৩",
  "4": "৪",
  "5": "৫",
  "6": "৬",
  "7": "৭",
  "8": "৮",
  "9": "৯",
};

/**
 * Converts ASCII digits (0-9) to Bengali numeral characters (০-৯).
 * Non-digit characters remain unchanged.
 */
export function enToBnDigits(val: number | string): string {
  const str = String(val);
  return str.replace(/[0-9]/g, (digit) => EN_TO_BN_DIGIT_MAP[digit] ?? digit);
}

export interface BadgeTypeLabelParams {
  designationCategory?: string | null;
  isGroupLeader?: boolean | null;
  membershipRole?: "assistant_group_leader" | "regular_member" | null;
}

/**
 * Maps a person's organizational category and/or group membership status
 * into the official Bengali badge-type color label.
 *
 * Rules:
 * - deputy_head -> সবুজ
 * - assistant_deputy_head -> হলুদ
 * - group_leader -> কমলা
 * - assistant_group_leader or regular_member -> লাল
 */
export function getBadgeTypeLabel(params: BadgeTypeLabelParams): BadgeTypeColor {
  const { designationCategory, isGroupLeader, membershipRole } = params;

  if (designationCategory === "deputy_head") {
    return "সবুজ";
  }

  if (designationCategory === "assistant_deputy_head") {
    return "হলুদ";
  }

  if (isGroupLeader || designationCategory === "group_leader") {
    return "কমলা";
  }

  if (
    membershipRole === "assistant_group_leader" ||
    designationCategory === "assistant_group_leader"
  ) {
    return "লাল";
  }

  if (membershipRole === "regular_member") {
    return "লাল";
  }

  // Safe fallback per specification
  return "লাল";
}
