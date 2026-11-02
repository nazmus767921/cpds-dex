import { bnToEnDigits, compareBadgeNumbers } from "@/domain/people/badge-sorter";

export interface RosterMemberItem {
  id: string;
  personId: string;
  name: string;
  badgeNo: string | null;
  membershipRole: "assistant_group_leader" | "regular_member" | string;
  sortOrder?: number | null;
  [key: string]: unknown;
}

/**
 * Sorts roster members according to official organizational report rules:
 * 1. If explicit sortOrder is specified, sorts ascending by sortOrder.
 * 2. Fallback: Assistant Group Leader (সহকারী গ্রুপ লিডার) is placed first.
 * 3. Remaining members sort ascending by natural badge number.
 * 4. Members without badge numbers appear at the end.
 */
export function sortRosterMembers<T extends RosterMemberItem>(members: T[]): T[] {
  const hasExplicitSortOrder = members.some(
    (m) => typeof m.sortOrder === "number"
  );

  if (hasExplicitSortOrder) {
    return [...members].sort((a, b) => {
      const orderA = typeof a.sortOrder === "number" ? a.sortOrder : 999999;
      const orderB = typeof b.sortOrder === "number" ? b.sortOrder : 999999;
      if (orderA !== orderB) return orderA - orderB;
      const badgeDiff = compareBadgeNumbers(a.badgeNo, b.badgeNo);
      if (badgeDiff !== 0) return badgeDiff;
      return (a.name || "").localeCompare(b.name || "", "bn");
    });
  }

  const assistants: T[] = [];
  const regularMembers: T[] = [];

  for (const member of members) {
    if (member.membershipRole === "assistant_group_leader") {
      assistants.push(member);
    } else {
      regularMembers.push(member);
    }
  }

  // If there are multiple assistants (rare/edge), sort them naturally as well
  assistants.sort((a, b) => compareBadgeNumbers(a.badgeNo, b.badgeNo));

  regularMembers.sort((a, b) => {
    const badgeDiff = compareBadgeNumbers(a.badgeNo, b.badgeNo);
    if (badgeDiff !== 0) return badgeDiff;
    return (a.name || "").localeCompare(b.name || "", "bn");
  });

  return [...assistants, ...regularMembers];
}

/**
 * Computes an Excel sheet / PDF export identifier from leader badge and leader name.
 * Example: Leader badge `16/2`, name `Nazmus Sakib` -> `2-nazmus_sakib`.
 * If override is supplied and non-empty, the override is used.
 */
export function computeGroupExportSlug(
  leaderBadge: string | null | undefined,
  leaderName: string,
  override?: string | null
): string {
  if (override && override.trim().length > 0) {
    return override.trim();
  }

  const sanitizedName = (leaderName || "")
    .trim()
    .toLowerCase()
    .replace(/[\s\-_]+/g, "_")
    .replace(/[^\w\u0980-\u09FF]/g, "")
    .replace(/_+/g, "_")
    .replace(/^_|_$/g, "") || "group";

  let badgePrefix = "";
  if (leaderBadge && leaderBadge.trim().length > 0) {
    const normalizedBadge = bnToEnDigits(leaderBadge.trim());
    // If badge has slash (e.g. 16/2), use the part after the last slash
    const parts = normalizedBadge.split("/");
    const lastPart = parts[parts.length - 1].trim();
    const cleanSegment = lastPart.replace(/[^\w]/g, "");
    if (cleanSegment.length > 0) {
      badgePrefix = cleanSegment;
    }
  }

  if (badgePrefix) {
    return `${badgePrefix}-${sanitizedName}`;
  }

  return sanitizedName;
}

export interface EligibilityResult {
  eligible: boolean;
  reason?: string;
}

/**
 * Pure validator to verify if a candidate person can be added to a group roster.
 * Invariants:
 * - Deputy heads and assistant deputy heads cannot belong to any group.
 * - A group's leader cannot be in their own roster.
 * - An active group leader of any group cannot be a roster member.
 * - A person cannot belong to multiple active groups at the same time.
 */
export function validateMembershipEligibility(
  personId: string,
  currentLeaderId: string,
  allActiveLeaderIds: Set<string>,
  personActiveGroupMap: Map<string, string>,
  candidateDesignationCategory?: string | null
): EligibilityResult {
  if (
    candidateDesignationCategory === "deputy_head" ||
    candidateDesignationCategory === "assistant_deputy_head"
  ) {
    return {
      eligible: false,
      reason: "উপ-প্রধান বা সহকারী উপ-প্রধান কোনো গ্রুপের সদস্য হতে পারেন না।",
    };
  }

  if (personId === currentLeaderId) {
    return {
      eligible: false,
      reason: "এই ব্যক্তি বর্তমান গ্রুপের গ্রুপ লিডার হিসেবে দায়িত্বপ্রাপ্ত, তাই সদস্য তালিকায় অন্তর্ভুক্ত করা যাবে না।",
    };
  }

  if (allActiveLeaderIds.has(personId)) {
    return {
      eligible: false,
      reason: "এই ব্যক্তি অন্য একটি সক্রিয় গ্রুপের গ্রুপ লিডার হিসেবে দায়িত্বপ্রাপ্ত, তাই সদস্য হিসেবে যোগ করা সম্ভব নয়।",
    };
  }

  const existingGroupId = personActiveGroupMap.get(personId);
  if (existingGroupId) {
    return {
      eligible: false,
      reason: "এই ব্যক্তি ইতিমধ্যে একটি সক্রিয় গ্রুপে অন্তর্ভুক্ত রয়েছেন।",
    };
  }

  return { eligible: true };
}
