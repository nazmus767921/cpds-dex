import { asc, eq } from "drizzle-orm";
import { db } from "@/server/db";
import {
  designations,
  groupMemberships,
  groups,
  people,
} from "@/server/db/schema";
import {
  assertPermission,
  type AuthenticatedActor,
} from "@/server/authorization";
import { hasPermission } from "@/domain/authorization";
import { bnToEnDigits } from "@/domain/people/badge-sorter";
import { enToBnDigits } from "@/domain/reports/badge-type-mapper";
import { computeBadgeAuditStats } from "@/domain/people/badge-audit-service";
import { getCurrentReportEvent } from "@/features/reports/services/report-event-service";
import type {
  ActiveGroupChoice,
  DuplicateBadgeGroup,
  EligibleCandidateOption,
  IssueCategoryMeta,
  IssueGroupItem,
  IssueGroupMemberOption,
  IssuePersonItem,
  IssuesSummaryCounts,
  IssuesWorkbenchPayload,
} from "../types";

function buildSuggestedBadges(
  prefix: string,
  missingBadgesBn: string[],
  maxBadgeNumber: number,
  neededCount: number
): string[] {
  const suggestions: string[] = [];
  const seen = new Set<string>();
  const targetCount = Math.max(neededCount, 20);

  const isBengaliDisplayPrefix =
    /[০-৯]/.test(prefix) || !/[0-9]/.test(prefix);
  const displayPrefix = isBengaliDisplayPrefix ? prefix : enToBnDigits(prefix);

  // 1. Prefer filling sequence gaps first
  for (const gapBadge of missingBadgesBn) {
    if (suggestions.length >= targetCount) break;
    const norm = bnToEnDigits(gapBadge).toLowerCase();
    if (!seen.has(norm)) {
      seen.add(norm);
      suggestions.push(gapBadge);
    }
  }

  // 2. Continue sequentially after highest assigned badge
  let nextNum = maxBadgeNumber + 1;
  while (suggestions.length < targetCount) {
    const candidate = `${displayPrefix}${enToBnDigits(nextNum)}`;
    const norm = bnToEnDigits(candidate).toLowerCase();
    if (!seen.has(norm)) {
      seen.add(norm);
      suggestions.push(candidate);
    }
    nextNum += 1;
  }

  return suggestions;
}

/**
 * Computes the complete live Issues Workbench payload in a single parallel
 * database round-trip (zero N+1 queries).
 */
export async function getIssuesWorkbenchData(
  actor: AuthenticatedActor
): Promise<IssuesWorkbenchPayload> {
  assertPermission(actor, "reports:view");

  const [
    allPeopleRows,
    activeGroupRows,
    activeMembershipRows,
    allDesignations,
    reportEvent,
  ] = await Promise.all([
    db
      .select({
        id: people.id,
        fullName: people.fullName,
        ansarId: people.ansarId,
        badgeNoOriginal: people.badgeNoOriginal,
        badgeSortKey: people.badgeSortKey,
        phone: people.phone,
        fatherName: people.fatherName,
        motherName: people.motherName,
        status: people.status,
        designationId: people.designationId,
        designationNameBn: designations.nameBn,
        designationCategory: designations.category,
      })
      .from(people)
      .leftJoin(designations, eq(people.designationId, designations.id))
      .orderBy(asc(people.badgeSortKey), asc(people.fullName)),

    db
      .select({
        id: groups.id,
        leaderPersonId: groups.leaderPersonId,
        sortOrder: groups.sortOrder,
      })
      .from(groups)
      .where(eq(groups.status, "active"))
      .orderBy(asc(groups.sortOrder), asc(groups.createdAt)),

    db
      .select({
        id: groupMemberships.id,
        groupId: groupMemberships.groupId,
        personId: groupMemberships.personId,
        membershipRole: groupMemberships.membershipRole,
        sortOrder: groupMemberships.sortOrder,
      })
      .from(groupMemberships)
      .where(eq(groupMemberships.status, "active"))
      .orderBy(asc(groupMemberships.sortOrder)),

    db
      .select({
        id: designations.id,
        category: designations.category,
        isActive: designations.isActive,
      })
      .from(designations)
      .where(eq(designations.isActive, true)),

    getCurrentReportEvent(actor),
  ]);

  const peopleById = new Map(allPeopleRows.map((p) => [p.id, p]));
  const activePeople = allPeopleRows.filter((p) => p.status === "active");

  // Map active group leadership & memberships
  const activeGroupIds = new Set(activeGroupRows.map((g) => g.id));
  const leaderOfGroupMap = new Map<string, { id: string; name: string }>();
  const groupNameMap = new Map<string, string>();

  for (const g of activeGroupRows) {
    const leader = g.leaderPersonId ? peopleById.get(g.leaderPersonId) : null;
    const gName = leader?.fullName ?? "অজানা গ্রুপ";
    groupNameMap.set(g.id, gName);
    if (g.leaderPersonId) {
      leaderOfGroupMap.set(g.leaderPersonId, { id: g.id, name: gName });
    }
  }

  const membershipByPersonId = new Map<
    string,
    {
      groupId: string;
      groupName: string;
      role: "assistant_group_leader" | "regular_member";
    }
  >();
  const membersByGroupId = new Map<string, IssueGroupMemberOption[]>();

  for (const m of activeMembershipRows) {
    if (!activeGroupIds.has(m.groupId)) continue;
    const memberPerson = peopleById.get(m.personId);
    if (!memberPerson || memberPerson.status !== "active") continue;

    if (!membershipByPersonId.has(m.personId)) {
      membershipByPersonId.set(m.personId, {
        groupId: m.groupId,
        groupName: groupNameMap.get(m.groupId) ?? "অজানা গ্রুপ",
        role: m.membershipRole,
      });
    }

    const list = membersByGroupId.get(m.groupId) ?? [];
    list.push({
      personId: memberPerson.id,
      fullName: memberPerson.fullName,
      badgeNoOriginal: memberPerson.badgeNoOriginal,
      phone: memberPerson.phone,
      membershipRole: m.membershipRole,
    });
    membersByGroupId.set(m.groupId, list);
  }

  const toIssuePerson = (
    p: (typeof activePeople)[number]
  ): IssuePersonItem => {
    const mem = membershipByPersonId.get(p.id);
    const led = leaderOfGroupMap.get(p.id);
    return {
      id: p.id,
      fullName: p.fullName,
      ansarId: p.ansarId,
      badgeNoOriginal: p.badgeNoOriginal,
      phone: p.phone,
      designationId: p.designationId,
      designationNameBn: p.designationNameBn,
      designationCategory: p.designationCategory,
      groupId: mem?.groupId ?? null,
      groupName: mem?.groupName ?? null,
      membershipRole: mem?.role ?? null,
      isLeaderOfGroupId: led?.id ?? null,
      isLeaderOfGroupName: led?.name ?? null,
    };
  };

  // --- 1. Person-level checks ---
  const deputyInGroup: IssuePersonItem[] = [];
  const unassignedPeople: IssuePersonItem[] = [];
  const missingBadgePeople: IssuePersonItem[] = [];
  const missingPhonePeople: IssuePersonItem[] = [];
  const missingAnsarIdPeople: IssuePersonItem[] = [];
  const missingFatherNamePeople: IssuePersonItem[] = [];
  const missingMotherNamePeople: IssuePersonItem[] = [];
  const badgeBuckets = new Map<string, IssuePersonItem[]>();

  let activeDeputyHeadCount = 0;

  for (const p of activePeople) {
    const item = toIssuePerson(p);
    const isDeputy =
      p.designationCategory === "deputy_head" ||
      p.designationCategory === "assistant_deputy_head";

    if (p.designationCategory === "deputy_head") {
      activeDeputyHeadCount += 1;
    }

    const isIncludedInReport =
      isDeputy || Boolean(item.isLeaderOfGroupId) || Boolean(item.groupId);

    // Error: Deputy assigned to a group
    if (isDeputy && (item.isLeaderOfGroupId || item.groupId)) {
      deputyInGroup.push(item);
    }

    // Warning: Unassigned active personnel
    if (!isIncludedInReport) {
      unassignedPeople.push(item);
    }

    // Warning: Missing badge (for report-included active personnel, matching readiness validator)
    const rawBadge = p.badgeNoOriginal?.trim();
    if (isIncludedInReport && !rawBadge) {
      missingBadgePeople.push(item);
    }

    // Warning: Duplicate badge (for report-included active personnel)
    if (isIncludedInReport && rawBadge) {
      const normalized = bnToEnDigits(rawBadge).toLowerCase();
      const bucket = badgeBuckets.get(normalized) ?? [];
      bucket.push(item);
      badgeBuckets.set(normalized, bucket);
    }

    // Info / Hygiene: Missing phone
    if (!p.phone || p.phone.trim() === "") {
      missingPhonePeople.push(item);
    }

    // Info / Hygiene: Missing Ansar ID
    if (!p.ansarId || p.ansarId.trim() === "") {
      missingAnsarIdPeople.push(item);
    }

    // Info / Hygiene: Missing father's name
    if (!p.fatherName || p.fatherName.trim() === "") {
      missingFatherNamePeople.push(item);
    }

    // Info / Hygiene: Missing mother's name
    if (!p.motherName || p.motherName.trim() === "") {
      missingMotherNamePeople.push(item);
    }
  }

  const missingDeputyHead = activeDeputyHeadCount === 0;

  const duplicateBadges: DuplicateBadgeGroup[] = [];
  for (const [normalizedBadge, bucket] of badgeBuckets.entries()) {
    if (bucket.length > 1) {
      duplicateBadges.push({
        normalizedBadge,
        displayBadge: bucket[0].badgeNoOriginal ?? normalizedBadge,
        people: bucket,
      });
    }
  }
  duplicateBadges.sort((a, b) =>
    a.normalizedBadge.localeCompare(b.normalizedBadge, undefined, {
      numeric: true,
    })
  );

  // --- 2. Group-level checks ---
  const groupsMissingLeader: IssueGroupItem[] = [];
  const groupsMissingAssistant: IssueGroupItem[] = [];
  const emptyGroups: IssueGroupItem[] = [];
  const activeGroupsChoices: ActiveGroupChoice[] = [];

  for (const g of activeGroupRows) {
    const leader = g.leaderPersonId ? peopleById.get(g.leaderPersonId) : null;
    const members = membersByGroupId.get(g.id) ?? [];
    const assistant = members.find(
      (m) => m.membershipRole === "assistant_group_leader"
    );
    const missingBadgeCount = members.filter(
      (m) => !m.badgeNoOriginal || m.badgeNoOriginal.trim() === ""
    ).length;

    const groupItem: IssueGroupItem = {
      id: g.id,
      name: leader?.fullName ?? "অজানা গ্রুপ",
      leaderPersonId: g.leaderPersonId ?? null,
      leaderName: leader?.fullName ?? null,
      leaderBadgeNo: leader?.badgeNoOriginal ?? null,
      leaderStatus: leader?.status ?? null,
      assistantLeaderName: assistant?.fullName ?? null,
      memberCount: members.length,
      missingBadgeCount,
      members,
    };

    activeGroupsChoices.push({
      id: g.id,
      name: groupItem.name,
      leaderName: groupItem.leaderName,
      leaderBadgeNo: groupItem.leaderBadgeNo,
      memberCount: members.length,
      hasAssistant: Boolean(assistant),
    });

    if (!leader || leader.status !== "active") {
      groupsMissingLeader.push(groupItem);
    }
    if (!assistant) {
      groupsMissingAssistant.push(groupItem);
    }
    if (members.length === 0) {
      emptyGroups.push(groupItem);
    }
  }

  // Sort group choices by smallest memberCount first for smart load-balancing suggestions
  activeGroupsChoices.sort((a, b) => {
    if (a.memberCount !== b.memberCount) return a.memberCount - b.memberCount;
    return a.name.localeCompare(b.name, "bn");
  });

  // --- 3. Badge sequence gap audit (Info / Hygiene) ---
  const departmentBadgePrefix = reportEvent.departmentBadgePrefix || "১৬/";
  const badgeGaps = computeBadgeAuditStats(
    activePeople.map((p) => ({ badgeNoOriginal: p.badgeNoOriginal })),
    departmentBadgePrefix
  );

  const nextSuggestedBadges = buildSuggestedBadges(
    departmentBadgePrefix,
    badgeGaps.missingBadgesBn,
    badgeGaps.maxBadgeNumber,
    missingBadgePeople.length + duplicateBadges.length
  );

  // --- 4. Candidate options for 1-click fixes ---
  const deputyHeadDesignation = allDesignations.find(
    (d) => d.category === "deputy_head"
  );

  // Eligible deputy candidates: active people not currently leading/member of a group
  const eligibleDeputyCandidates: EligibleCandidateOption[] = activePeople
    .filter((p) => {
      const hasGroup =
        leaderOfGroupMap.has(p.id) || membershipByPersonId.has(p.id);
      return !hasGroup && p.designationCategory !== "deputy_head";
    })
    .map((p) => ({
      id: p.id,
      fullName: p.fullName,
      badgeNoOriginal: p.badgeNoOriginal,
      phone: p.phone,
      designationNameBn: p.designationNameBn,
      designationCategory: p.designationCategory,
    }));

  // Eligible leader candidates: active people not deputy, not already leading a group, not in a roster
  const eligibleLeaderCandidates: EligibleCandidateOption[] = activePeople
    .filter((p) => {
      const isDeputy =
        p.designationCategory === "deputy_head" ||
        p.designationCategory === "assistant_deputy_head";
      return (
        !isDeputy &&
        !leaderOfGroupMap.has(p.id) &&
        !membershipByPersonId.has(p.id)
      );
    })
    .map((p) => ({
      id: p.id,
      fullName: p.fullName,
      badgeNoOriginal: p.badgeNoOriginal,
      phone: p.phone,
      designationNameBn: p.designationNameBn,
      designationCategory: p.designationCategory,
    }));

  // --- 5. Assemble category metadata ---
  const categories: IssueCategoryMeta[] = [
    // Errors
    {
      code: "DEPUTY_ASSIGNED_TO_GROUP",
      severity: "error",
      titleBn: "উপ-প্রধান গ্রুপে অন্তর্ভুক্ত",
      titleEn: "Deputy assigned to group",
      descBn:
        "স্বতন্ত্র পদবিপ্রাপ্ত উপ-প্রধান বা সহকারী উপ-প্রধান কোনো গ্রুপের সদস্য হতে পারেন না।",
      descEn:
        "Independent Deputy Head or Assistant Deputy Head cannot belong to a group roster.",
      count: deputyInGroup.length,
      routeScope: ["people", "groups", "reports", "dashboard"],
    },
    {
      code: "GROUP_MISSING_LEADER",
      severity: "error",
      titleBn: "গ্রুপ লিডার অনুপস্থিত বা নিষ্ক্রিয়",
      titleEn: "Group missing or inactive leader",
      descBn:
        "এই গ্রুপগুলোর লিডার অনুপস্থিত অথবা নিষ্ক্রিয় অবস্থায় আছেন। নতুন লিডার নির্ধারণ করুন।",
      descEn:
        "These groups have no active leader. Assign an eligible active leader.",
      count: groupsMissingLeader.length,
      routeScope: ["groups", "reports", "dashboard"],
    },
    // Warnings
    {
      code: "MISSING_DEPUTY_HEAD",
      severity: "warning",
      titleBn: "উপ-প্রধান নির্ধারিত নেই",
      titleEn: "No Deputy Head assigned",
      descBn:
        "সম্মিলিত প্রতিবেদনের শীর্ষ স্তরে কমপক্ষে একজন সক্রিয় উপ-প্রধান নির্ধারণ করা প্রয়োজন।",
      descEn:
        "At least one active Deputy Head should be assigned for the combined report.",
      count: missingDeputyHead ? 1 : 0,
      routeScope: ["people", "reports", "dashboard"],
    },
    {
      code: "DUPLICATE_BADGE_NUMBER",
      severity: "warning",
      titleBn: "ডুপ্লিকেট ব্যাজ নম্বর",
      titleEn: "Duplicate badge numbers",
      descBn:
        "একাধিক সক্রিয় আনসারের মাঝে একই ব্যাজ নম্বর রয়েছে। প্রতিটি ব্যাজ স্বতন্ত্র করুন।",
      descEn:
        "Multiple active Ansar share the same badge number. Update to unique numbers.",
      count: duplicateBadges.length,
      routeScope: ["people", "reports", "dashboard"],
    },
    {
      code: "UNASSIGNED_ACTIVE_PERSONNEL",
      severity: "warning",
      titleBn: "গ্রুপবিহীন সক্রিয় আনসার",
      titleEn: "Unassigned active Ansar",
      descBn:
        "এই সক্রিয় আনসাররা কোনো গ্রুপে বা শীর্ষ পদে নিযুক্ত নন, তাই প্রতিবেদনে অন্তর্ভুক্ত হবেন না।",
      descEn:
        "Active Ansar without a group or top leadership role are excluded from reports.",
      count: unassignedPeople.length,
      routeScope: ["people", "groups", "reports", "dashboard"],
    },
    {
      code: "MISSING_BADGE_NUMBER",
      severity: "warning",
      titleBn: "ব্যাজ নম্বর অনুপস্থিত",
      titleEn: "Missing badge numbers",
      descBn:
        "প্রতিবেদনে অন্তর্ভুক্ত আনসারদের ব্যাজ নম্বর ফাঁকা আছে। ইনলাইন বা অটো-ফিল করে পূরণ করুন।",
      descEn:
        "Report-included Ansar are missing badge numbers. Edit inline or auto-fill sequentially.",
      count: missingBadgePeople.length,
      routeScope: ["people", "groups", "reports", "dashboard"],
    },
    {
      code: "GROUP_MISSING_ASSISTANT_LEADER",
      severity: "warning",
      titleBn: "সহকারী গ্রুপ লিডার নেই",
      titleEn: "Groups missing assistant leader",
      descBn:
        "এই গ্রুপগুলোতে কোনো সহকারী লিডার নির্ধারিত নেই। রোস্টার থেকে একজনকে মনোনীত করুন।",
      descEn:
        "These groups do not have an assistant leader. Promote a member with one click.",
      count: groupsMissingAssistant.length,
      routeScope: ["groups", "reports", "dashboard"],
    },
    {
      code: "GROUP_NO_MEMBERS",
      severity: "warning",
      titleBn: "সদস্যবিহীন খালি গ্রুপ",
      titleEn: "Empty groups (no members)",
      descBn:
        "এই গ্রুপগুলোর রোস্টারে কোনো সদস্য যুক্ত নেই। গ্রুপবিহীন আনসার যোগ করুন।",
      descEn:
        "These groups have no roster members yet. Add unassigned Ansar or open the group.",
      count: emptyGroups.length,
      routeScope: ["groups", "reports", "dashboard"],
    },
    // Info / Data Hygiene (excluded from urgent badge count)
    {
      code: "MISSING_PHONE",
      severity: "info",
      titleBn: "মোবাইল নম্বর অনুপস্থিত",
      titleEn: "Missing phone numbers",
      descBn:
        "জরুরি যোগাযোগের জন্য এই আনসারদের মোবাইল নম্বর যুক্ত করা হয়নি (ঐচ্ছিক ডাটা মানোন্নয়ন)।",
      descEn:
        "These active Ansar do not have a phone number recorded (optional data hygiene).",
      count: missingPhonePeople.length,
      routeScope: ["people"],
    },
    {
      code: "MISSING_ANSAR_ID",
      severity: "info",
      titleBn: "আনসার আইডি অনুপস্থিত",
      titleEn: "Missing Ansar IDs",
      descBn:
        "এই সক্রিয় আনসারদের আনসার আইডি নম্বর পূরণ করা হয়নি (ঐচ্ছিক ডাটা মানোন্নয়ন)।",
      descEn:
        "These active Ansar do not have an Ansar ID recorded (optional data hygiene).",
      count: missingAnsarIdPeople.length,
      routeScope: ["people"],
    },
    {
      code: "MISSING_FATHER_NAME",
      severity: "info",
      titleBn: "পিতার নাম অনুপস্থিত",
      titleEn: "Missing father's name",
      descBn:
        "এই সক্রিয় আনসারদের পিতার নাম পূরণ করা হয়নি (ঐচ্ছিক ডাটা মানোন্নয়ন)।",
      descEn:
        "These active Ansar do not have a father's name recorded (optional data hygiene).",
      count: missingFatherNamePeople.length,
      routeScope: ["people"],
    },
    {
      code: "MISSING_MOTHER_NAME",
      severity: "info",
      titleBn: "মাতার নাম অনুপস্থিত",
      titleEn: "Missing mother's name",
      descBn:
        "এই সক্রিয় আনসারদের মাতার নাম পূরণ করা হয়নি (ঐচ্ছিক ডাটা মানোন্নয়ন)।",
      descEn:
        "These active Ansar do not have a mother's name recorded (optional data hygiene).",
      count: missingMotherNamePeople.length,
      routeScope: ["people"],
    },
    {
      code: "BADGE_SEQUENCE_GAPS",
      severity: "info",
      titleBn: "ফাঁকা ব্যাজ ক্রম (অডিট)",
      titleEn: "Badge sequence gaps",
      descBn:
        "১ থেকে সর্বোচ্চ ব্যাজ নম্বরের মধ্যে অব্যবহৃত বা ফাঁকা ব্যাজ নম্বরসমূহ।",
      descEn:
        "Unused badge sequence numbers between 1 and the highest issued badge.",
      count: badgeGaps.missingCount,
      routeScope: ["reports", "people"],
    },
  ];

  const errorCount = categories
    .filter((c) => c.severity === "error")
    .reduce((sum, c) => sum + c.count, 0);
  const warningCount = categories
    .filter((c) => c.severity === "warning")
    .reduce((sum, c) => sum + c.count, 0);
  const infoCount = categories
    .filter((c) => c.severity === "info")
    .reduce((sum, c) => sum + c.count, 0);

  const urgentCount = errorCount + warningCount;
  const totalCount = urgentCount + infoCount;

  return {
    summary: {
      errorCount,
      warningCount,
      urgentCount,
      infoCount,
      totalCount,
      isReportReady: errorCount === 0,
      departmentBadgePrefix,
      nextSuggestedBadges,
    },
    categories,
    items: {
      deputyInGroup,
      groupsMissingLeader,
      missingDeputyHead,
      duplicateBadges,
      unassignedPeople,
      missingBadgePeople,
      groupsMissingAssistant,
      emptyGroups,
      missingPhonePeople,
      missingAnsarIdPeople,
      missingFatherNamePeople,
      missingMotherNamePeople,
      badgeGaps,
    },
    options: {
      activeGroups: activeGroupsChoices,
      deputyHeadDesignationId: deputyHeadDesignation?.id ?? null,
      eligibleDeputyCandidates,
      eligibleLeaderCandidates,
    },
    permissions: {
      canUpdatePeople: hasPermission(actor.role, "people:update"),
      canAssignGroup: hasPermission(actor.role, "groups:assign"),
      canUpdateGroup: hasPermission(actor.role, "groups:update"),
      canCreatePeople: hasPermission(actor.role, "people:create"),
    },
  };
}

/**
 * Lightweight summary for global header/sidebar indicators and contextual route strips.
 */
export async function getIssuesSummary(
  actor: AuthenticatedActor
): Promise<IssuesSummaryCounts> {
  const full = await getIssuesWorkbenchData(actor);
  return {
    errorCount: full.summary.errorCount,
    warningCount: full.summary.warningCount,
    urgentCount: full.summary.urgentCount,
    infoCount: full.summary.infoCount,
    totalCount: full.summary.totalCount,
    isReportReady: full.summary.isReportReady,
    categories: full.categories
      .filter((c) => c.count > 0)
      .map((c) => ({
        code: c.code,
        severity: c.severity,
        count: c.count,
        titleBn: c.titleBn,
        titleEn: c.titleEn,
        routeScope: c.routeScope,
      })),
  };
}
