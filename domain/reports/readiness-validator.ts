import { bnToEnDigits } from "@/domain/people/badge-sorter";
import type {
  CombinedReportReadiness,
  CombinedReportSourcePerson,
  ReadinessIssue,
} from "./types";

export interface ActiveGroupSummary {
  id: string;
  leaderPersonId?: string | null;
  hasAssistantLeader?: boolean;
}

/**
 * Determines whether an active person is eligible for inclusion in the
 * Combined Organizational Report.
 *
 * Rule:
 * 1. Must be active.
 * 2. Must be either:
 *    - Deputy Head (উপ-প্রধান)
 *    - Assistant Deputy Head (সহকারী উপ-প্রধান)
 *    - Active Group Leader
 *    - Active Group Member (Assistant Group Leader or Regular Member)
 *
 * Unassigned personnel are strictly excluded from the combined report rows.
 */
export function isPersonIncludedInCombinedReport(
  person: CombinedReportSourcePerson
): boolean {
  if (person.status !== "active") {
    return false;
  }

  if (
    person.designationCategory === "deputy_head" ||
    person.designationCategory === "assistant_deputy_head"
  ) {
    return true;
  }

  if (person.activeGroupLeaderOfId) {
    return true;
  }

  if (person.activeMembershipGroupId) {
    return true;
  }

  return false;
}

/**
 * Audits the dataset of candidate personnel and active groups to produce
 * a structured report readiness assessment before document generation.
 */
export function validateCombinedReportReadiness(
  candidates: CombinedReportSourcePerson[],
  activeGroups: ActiveGroupSummary[] = []
): CombinedReportReadiness {
  const issues: ReadinessIssue[] = [];

  const activeCandidates = candidates.filter((p) => p.status === "active");

  const tierCounts = {
    deputyHead: 0,
    assistantDeputyHead: 0,
    groupLeader: 0,
    groupMember: 0,
  };

  const includedPersons: CombinedReportSourcePerson[] = [];
  let totalUnassignedPersonnel = 0;

  for (const person of activeCandidates) {
    if (isPersonIncludedInCombinedReport(person)) {
      includedPersons.push(person);

      // Categorize into tiers
      if (person.designationCategory === "deputy_head") {
        tierCounts.deputyHead += 1;
      } else if (person.designationCategory === "assistant_deputy_head") {
        tierCounts.assistantDeputyHead += 1;
      } else if (person.activeGroupLeaderOfId) {
        tierCounts.groupLeader += 1;
      } else if (person.activeMembershipGroupId) {
        tierCounts.groupMember += 1;
      }
    } else {
      totalUnassignedPersonnel += 1;
      issues.push({
        code: "UNASSIGNED_ACTIVE_PERSONNEL",
        severity: "warning",
        personId: person.id,
        personName: person.name,
        messageBn: `কর্মী '${person.name}' কোনো সক্রিয় গ্রুপে বা শীর্ষ পদে নিযুক্ত নন (প্রতিবেদনে অন্তর্ভুক্ত হবে না)`,
        messageEn: `Personnel '${person.name}' has no active group assignment or top role (excluded from report)`,
      });
    }
  }

  // Check for missing deputy head
  if (tierCounts.deputyHead === 0) {
    issues.push({
      code: "MISSING_DEPUTY_HEAD",
      severity: "warning",
      messageBn: "সংগঠনে কোনো সক্রিয় 'উপ-প্রধান' নির্ধারিত নেই",
      messageEn: "No active Deputy Head is assigned",
    });
  }

  // Check for invariant violation: Deputy head or assistant deputy head assigned to a group
  for (const person of activeCandidates) {
    const isDeputy =
      person.designationCategory === "deputy_head" ||
      person.designationCategory === "assistant_deputy_head";

    if (isDeputy && (person.activeGroupLeaderOfId || person.activeMembershipGroupId)) {
      issues.push({
        code: "DEPUTY_ASSIGNED_TO_GROUP",
        severity: "error",
        personId: person.id,
        personName: person.name,
        messageBn: `স্বতন্ত্র পদবিপ্রাপ্ত '${person.name}' (${person.designationNameBn ?? "উপ-প্রধান"}) গ্রুপে অন্তর্ভুক্ত রয়েছেন, যা অননুমোদিত`,
        messageEn: `Deputy '${person.name}' is assigned to a group, which violates independent role hierarchy`,
      });
    }
  }

  // Check for missing badge numbers among included rows
  for (const person of includedPersons) {
    const rawBadge = person.badgeNoOriginal?.trim();
    if (!rawBadge) {
      issues.push({
        code: "MISSING_BADGE_NUMBER",
        severity: "warning",
        personId: person.id,
        personName: person.name,
        messageBn: `কর্মী '${person.name}'-এর ব্যাজ নম্বর অনুপস্থিত`,
        messageEn: `Badge number missing for '${person.name}'`,
      });
    }
  }

  // Check for duplicate badge numbers among included rows
  const badgeMap = new Map<string, CombinedReportSourcePerson[]>();
  for (const person of includedPersons) {
    const rawBadge = person.badgeNoOriginal?.trim();
    if (rawBadge) {
      const normalizedBadge = bnToEnDigits(rawBadge).toLowerCase();
      const existing = badgeMap.get(normalizedBadge) ?? [];
      existing.push(person);
      badgeMap.set(normalizedBadge, existing);
    }
  }

  for (const [normalizedBadge, persons] of badgeMap.entries()) {
    if (persons.length > 1) {
      const names = persons.map((p) => p.name).join(", ");
      issues.push({
        code: "DUPLICATE_BADGE_NUMBER",
        severity: "warning",
        badgeNo: normalizedBadge,
        messageBn: `ব্যাজ নম্বর '${persons[0].badgeNoOriginal}' একাধিক কর্মীর মাঝে ডুপ্লিকেট রয়েছে (${names})`,
        messageEn: `Duplicate badge number '${persons[0].badgeNoOriginal}' across multiple personnel (${names})`,
      });
    }
  }

  // Check active groups missing assistant leader
  for (const group of activeGroups) {
    if (group.hasAssistantLeader === false) {
      issues.push({
        code: "GROUP_MISSING_ASSISTANT_LEADER",
        severity: "warning",
        groupId: group.id,
        messageBn: "গ্রুপটিতে কোনো সহকারী গ্রুপ লিডার নির্ধারিত নেই",
        messageEn: "Group does not have an assigned assistant group leader",
      });
    }
  }

  const hasErrors = issues.some((i) => i.severity === "error");

  return {
    isReady: !hasErrors,
    canExport: !hasErrors,
    totalActivePersonnel: activeCandidates.length,
    totalIncludedRows: includedPersons.length,
    totalUnassignedPersonnel,
    tierCounts,
    issues,
  };
}
