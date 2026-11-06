import { compareBadgeNumbers } from "@/domain/people/badge-sorter";
import { enToBnDigits, getBadgeTypeLabel } from "./badge-type-mapper";
import { isPersonIncludedInCombinedReport } from "./readiness-validator";
import type {
  CombinedReportRow,
  CombinedReportSourcePerson,
  CombinedReportTier,
} from "./types";

/**
 * Natural comparator using the domain badge sorter, with deterministic
 * tie-breaking on name and ID.
 */
function compareCandidatesNaturally(
  a: CombinedReportSourcePerson,
  b: CombinedReportSourcePerson
): number {
  const badgeCmp = compareBadgeNumbers(a.badgeNoOriginal, b.badgeNoOriginal);
  if (badgeCmp !== 0) {
    return badgeCmp;
  }

  const nameCmp = a.name.localeCompare(b.name);
  if (nameCmp !== 0) {
    return nameCmp;
  }

  return a.id.localeCompare(b.id);
}

/**
 * Pure 4-tier hierarchy sorting engine for the Combined Organizational Report.
 *
 * Confirmed Order:
 * 1. উপ-প্রধান (Deputy Head) first.
 * 2. All সহকারী উপ-প্রধান (Assistant Deputy Heads) ordered by designation
 *    position: - ১, - ২, then additional positions in ascending order.
 * 3. All গ্রুপ লিডার (Group Leaders) together in one section, sorted by badge number
 *    ascending using natural/numeric-segment sorting.
 * 4. All group members (সহকারী গ্রুপ লিডার plus regular group members) in one flat
 *    list, globally sorted by badge number ascending, regardless of group.
 *
 * Constraints strictly enforced:
 * - Unassigned personnel are excluded from the report rows.
 * - Group leaders are strictly omitted from Tier 4 (no duplicates).
 * - Continuous serial numbers (1 to N, and Bengali ১ to N) are generated
 *   without mutating personnel records.
 * - Zero group headings or group-wise member blocks.
 */
export interface BuildCombinedReportOptions {
  onlyLeadership?: boolean;
}

export function buildCombinedReportRows(
  candidates: CombinedReportSourcePerson[],
  options?: BuildCombinedReportOptions
): CombinedReportRow[] {
  // 1. Filter to active and included personnel (excludes unassigned personnel)
  const eligible = candidates.filter(isPersonIncludedInCombinedReport);

  const seenPersonIds = new Set<string>();

  // Tier 1: Deputy Head(s)
  const tier1Candidates: CombinedReportSourcePerson[] = [];
  for (const person of eligible) {
    if (person.designationCategory === "deputy_head" && !seenPersonIds.has(person.id)) {
      tier1Candidates.push(person);
      seenPersonIds.add(person.id);
    }
  }
  tier1Candidates.sort(compareCandidatesNaturally);

  // Tier 2: Assistant Deputy Heads sorted by positionOrder ASC, then natural badge
  const tier2Candidates: CombinedReportSourcePerson[] = [];
  for (const person of eligible) {
    if (
      person.designationCategory === "assistant_deputy_head" &&
      !seenPersonIds.has(person.id)
    ) {
      tier2Candidates.push(person);
      seenPersonIds.add(person.id);
    }
  }
  tier2Candidates.sort((a, b) => {
    const posA = a.designationPositionOrder ?? 9999;
    const posB = b.designationPositionOrder ?? 9999;
    if (posA !== posB) {
      return posA - posB;
    }
    return compareCandidatesNaturally(a, b);
  });

  // Tier 3: All active Group Leaders sorted by natural badge
  const tier3Candidates: CombinedReportSourcePerson[] = [];
  for (const person of eligible) {
    if (person.activeGroupLeaderOfId && !seenPersonIds.has(person.id)) {
      tier3Candidates.push(person);
      seenPersonIds.add(person.id);
    }
  }
  tier3Candidates.sort(compareCandidatesNaturally);

  // Tier 4: All active group members (assistant leaders + regular members)
  // in one flat list, globally sorted by natural badge
  const tier4Candidates: CombinedReportSourcePerson[] = [];
  for (const person of eligible) {
    if (person.activeMembershipGroupId && !seenPersonIds.has(person.id)) {
      tier4Candidates.push(person);
      seenPersonIds.add(person.id);
    }
  }
  tier4Candidates.sort(compareCandidatesNaturally);

  // Assemble full 4-tier ordered sequence
  const combinedEntries: {
    person: CombinedReportSourcePerson;
    tier: CombinedReportTier;
  }[] = [
    ...tier1Candidates.map((person) => ({ person, tier: "deputy_head" as const })),
    ...tier2Candidates.map((person) => ({
      person,
      tier: "assistant_deputy_head" as const,
    })),
    ...tier3Candidates.map((person) => ({
      person,
      tier: "group_leader" as const,
    })),
    ...(options?.onlyLeadership
      ? []
      : tier4Candidates.map((person) => ({
          person,
          tier: "group_member" as const,
        }))),
  ];

  // Map to final immutable CombinedReportRow contract with continuous serials
  return combinedEntries.map(({ person, tier }, index) => {
    const serialNo = index + 1;
    const serialNoBn = enToBnDigits(serialNo);
    const badgeTypeLabel = getBadgeTypeLabel({
      designationCategory: person.designationCategory,
      isGroupLeader: tier === "group_leader",
      membershipRole: person.activeMembershipRole,
    });

    return {
      serialNo,
      serialNoBn,
      badgeNoOriginal: person.badgeNoOriginal,
      badgeTypeLabel,
      tier,
      personId: person.id,
      name: person.name,
      ansarId: person.ansarId,
      codeNo: person.codeNo,
      phone: person.phone,
      fatherName: person.fatherName,
      motherName: person.motherName,
      designationNameBn: person.designationNameBn,
      signature: null,
      reportDate: null,
      remarks: null,
    };
  });
}
