import { computeGroupExportSlug, sortRosterMembers } from "@/domain/groups/roster-engine";
import { enToBnDigits } from "@/domain/reports/badge-type-mapper";
import type {
  AllGroupsReportPayload,
  GroupReadinessIssue,
  GroupReportMember,
  GroupReportPayload,
  GroupReportRow,
  RawGroupReportData,
} from "@/domain/reports/types";

/**
 * Sanitizes an Excel worksheet name to adhere to Microsoft Excel limits:
 * - Max 31 characters
 * - Prohibited characters stripped: \ / ? * [ ] :
 * - Deduplicates collisions across sheets in the same workbook by appending -2, -3...
 */
export function sanitizeExcelSheetName(
  slug: string,
  existingNames: Set<string>
): string {
  // Strip prohibited Excel characters: \ / ? * [ ] :
  let clean = (slug || "")
    .trim()
    .replace(/[\\/?*[\]:]/g, "")
    .replace(/\s+/g, "_")
    .replace(/_+/g, "_")
    .replace(/^[-_]+|[-_]+$/g, "");

  if (!clean) {
    clean = "sheet";
  }

  // Initial truncation to 31 chars
  if (clean.length > 31) {
    clean = clean.slice(0, 31).replace(/_+$/, "");
  }

  if (!existingNames.has(clean)) {
    existingNames.add(clean);
    return clean;
  }

  // Handle collision by appending -2, -3...
  let counter = 2;
  while (true) {
    const suffix = `-${counter}`;
    const maxBaseLen = 31 - suffix.length;
    const base = clean.slice(0, maxBaseLen).replace(/_+$/, "");
    const candidate = `${base}${suffix}`;
    if (!existingNames.has(candidate)) {
      existingNames.add(candidate);
      return candidate;
    }
    counter++;
  }
}

/**
 * Validates readiness of a group to generate its official individual report.
 */
export function validateGroupReportReadiness(
  group: RawGroupReportData
): GroupReadinessIssue[] {
  const issues: GroupReadinessIssue[] = [];

  if (!group.leader) {
    issues.push({
      code: "GROUP_MISSING_LEADER",
      severity: "error",
      messageBn: "গ্রুপের কোনো গ্রুপ লিডার নির্ধারিত নেই।",
      messageEn: "Group does not have an assigned group leader.",
    });
  }

  const hasAssistant = group.members.some(
    (m) => m.membershipRole === "assistant_group_leader"
  );

  if (!hasAssistant) {
    issues.push({
      code: "GROUP_MISSING_ASSISTANT_LEADER",
      severity: "warning",
      messageBn: "গ্রুপের সহকারী গ্রুপ লিডার নির্ধারিত নেই।",
      messageEn: "Group does not have an assigned assistant group leader.",
    });
  }

  if (group.members.length === 0) {
    issues.push({
      code: "GROUP_NO_MEMBERS",
      severity: "warning",
      messageBn: "গ্রুপে কোনো সদস্য অন্তর্ভুক্ত নেই।",
      messageEn: "Group roster does not contain any members.",
    });
  }

  for (const m of group.members) {
    if (!m.badgeNo || m.badgeNo.trim() === "") {
      issues.push({
        code: "MISSING_BADGE_NUMBER",
        severity: "warning",
        messageBn: `${m.name}-এর ব্যাজ নম্বর অনুপস্থিত।`,
        messageEn: `Badge number missing for ${m.name}.`,
        personId: m.personId,
        personName: m.name,
      });
    }
  }

  return issues;
}

/**
 * Pure domain function to transform raw group records into an official individual group report payload.
 * Enforces:
 * 1. Complete exclusion of the group leader from report rows.
 * 2. Assistant group leader placed strictly at Row 1.
 * 3. Remaining members naturally sorted ascending by badge number.
 * 4. Serials restarting at 1 (১, ২, ৩...).
 * 5. Red badge type label ("লাল") for all roster members.
 */
export function buildGroupReportPayload(
  group: RawGroupReportData,
  existingSheetNames?: Set<string>
): GroupReportPayload {
  const leaderId = group.leader?.id;

  // 1. Filter out group leader if accidentally present in members list
  const rosterCandidates = group.members.filter(
    (m) => m.personId !== leaderId
  );

  // 2. Sort roster: Assistant Group Leader 1st, then natural badge sort
  const sortedRoster = sortRosterMembers<GroupReportMember>(rosterCandidates);

  // 3. Map to report rows with continuous serials restarting at 1
  const rows: GroupReportRow[] = sortedRoster.map((member, index) => {
    const serialNo = index + 1;
    return {
      serialNo,
      id: member.id || member.personId,
      membershipId: (member.membershipId as string | undefined) || member.id || member.personId,
      serialNoBn: enToBnDigits(serialNo),
      personId: member.personId,
      name: member.name,
      badgeNo: member.badgeNo,
      badgeTypeLabel: "লাল",
      ansarId: typeof member.ansarId === "string" ? member.ansarId : null,
      codeNo: typeof member.codeNo === "string" ? member.codeNo : null,
      phone: typeof member.phone === "string" ? member.phone : null,
      fatherName: typeof member.fatherName === "string" ? member.fatherName : null,
      motherName: typeof member.motherName === "string" ? member.motherName : null,
      membershipRole: member.membershipRole,
      signature: null,
      reportDate: null,
      remarks: null,
    };
  });

  // 4. Derive export slug
  const rawSlug = computeGroupExportSlug(
    group.leader?.badgeNo,
    group.leader?.name || group.name,
    group.exportSlugOverride
  );

  const exportSlug = sanitizeExcelSheetName(
    rawSlug,
    existingSheetNames || new Set()
  );

  // 5. Find assistant leader
  const assistantMember = sortedRoster.find(
    (m) => m.membershipRole === "assistant_group_leader"
  );
  const assistantLeader = assistantMember
    ? {
        id: assistantMember.personId,
        name: assistantMember.name,
        badgeNo: assistantMember.badgeNo,
      }
    : null;

  const issues = validateGroupReportReadiness(group);

  return {
    groupId: group.id,
    groupName: group.name,
    exportSlug,
    leader: group.leader
      ? {
          id: group.leader.id,
          name: group.leader.name,
          badgeNo: group.leader.badgeNo,
        }
      : null,
    assistantLeader,
    rows,
    totalMembers: rows.length,
    issues,
  };
}

/**
 * Aggregates all active groups into a consolidated payload, ensuring unique Excel sheet names across tabs.
 */
export function buildAllGroupsReportPayload(
  groups: RawGroupReportData[]
): AllGroupsReportPayload {
  const existingSheetNames = new Set<string>();

  const processedGroups = groups.map((g) =>
    buildGroupReportPayload(g, existingSheetNames)
  );

  const totalMembers = processedGroups.reduce(
    (sum, g) => sum + g.totalMembers,
    0
  );

  return {
    groups: processedGroups,
    totalGroups: processedGroups.length,
    totalMembers,
  };
}
