"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

import { useI18n } from "@/lib/i18n";
import { formatIsoToBnDate } from "@/features/reports/schemas/report-export-schema";
import { enToBnDigits } from "@/domain/reports/badge-type-mapper";
import { compareBadgeNumbers } from "@/domain/people/badge-sorter";
import { Button, buttonVariants } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
import {
  Table,
  TableHeader,
  TableBody,
  TableHead,
  TableRow,
  TableCell,
} from "@/components/ui/table";
import {
  CheckCircleIcon,
  WarningIcon,
  CircleIcon,
  AddIcon,
  GroupsIcon,
  FileDownloadIcon,
  CalendarIcon,
  ChevronRightIcon,
  ArrowRightIcon,
  HistoryIcon,
  SearchIcon,
  DownloadIcon,
  SortIcon,
  CloseIcon,
  PrinterIcon,
  SpinnerIcon,
} from "@/lib/icons";
import { printReportFile } from "@/features/reports/lib/print-report";
import { FormatDownloadDropdown } from "./format-download-dropdown";
import { BackupRestoreDropdown } from "./backup-restore-dropdown";
import { useIssues } from "@/features/issues/components/issues-provider";
import { isValidIssueCategoryCode } from "@/features/issues/types";
import type { GroupedIssueItem } from "@/features/reports/lib/issue-fix-links";

export interface DashboardGroupSummaryItem {
  groupId: string;
  leaderName: string;
  leaderBadge: string | null;
  totalMembers: number;
  issueCount: number;
}

export interface DashboardRecentRunItem {
  id: string;
  reportType: string;
  eventName: string;
  rowCount: number;
  createdAt: Date | string;
}

interface DashboardViewProps {
  reportEvent: {
    eventName: string;
    divisionName: string;
    reportDate: string;
  };
  totalActivePersonnel: number;
  deputyHeadCount: number;
  assistantDeputyHeadCount: number;
  groupLeaderCount?: number;
  groupMemberCount?: number;
  unassignedCount?: number;
  totalGroups: number;
  totalMembers: number;
  groupedIssues: GroupedIssueItem[];
  step1Done: boolean;
  step2Done: boolean;
  step3Done: boolean;
  step4Done: boolean;
  step5Done: boolean;
  stepsCompletedCount: number;
  progressPercent: number;
  permissions: {
    canCreatePeople: boolean;
    canCreateGroup: boolean;
    canImport: boolean;
    canExportReport: boolean;
    canManageSettings?: boolean;
    canAssignGroup?: boolean;
    canUpdatePeople?: boolean;
  };
  missingBadgesCount?: number;
  groupsSummary?: DashboardGroupSummaryItem[];
  recentRuns?: DashboardRecentRunItem[];
}

function getEnglishIssueSummary(code: string, count: number): string {
  switch (code) {
    case "UNASSIGNED_ACTIVE_PERSONNEL":
      return `${count} Ansar not assigned to any group`;
    case "MISSING_DEPUTY_HEAD":
      return "Deputy Head designation is required";
    case "MISSING_ASSISTANT_LEADER":
      return `${count} group(s) missing assistant leader`;
    case "MISSING_BADGE":
      return `${count} Ansar missing badge number`;
    case "DUPLICATE_BADGE":
    case "DUPLICATE_BADGE_NUMBER":
      return `${count} duplicate badge number(s) found`;
    case "EMPTY_ROSTER_GROUP":
      return `${count} group(s) have no members`;
    case "MISSING_OR_INACTIVE_LEADER":
      return `${count} group(s) missing or inactive leader`;
    default:
      return `${count} issue(s) need attention`;
  }
}

function formatDisplayDate(dateStr: string, isEn: boolean): string {
  if (!dateStr) return "";
  if (!isEn) return formatIsoToBnDate(dateStr);
  const parts = dateStr.split("-");
  if (parts.length === 3) {
    const [y, m, d] = parts;
    return `${d}/${m}/${y}`;
  }
  return dateStr;
}

export function DashboardView({
  reportEvent,
  totalActivePersonnel,
  deputyHeadCount,
  assistantDeputyHeadCount,
  groupLeaderCount,
  groupMemberCount,
  unassignedCount,
  totalGroups,
  totalMembers,
  groupedIssues,
  step1Done,
  step2Done,
  step3Done,
  step4Done,
  step5Done,
  stepsCompletedCount,
  progressPercent,
  permissions,
  missingBadgesCount,
  groupsSummary = [],
  recentRuns = [],
}: DashboardViewProps) {
  const router = useRouter();
  const { locale } = useI18n();
  const isEn = locale === "en";
  const fmt = (val: number | string) => (isEn ? String(val) : enToBnDigits(val));

  const {
    canCreatePeople,
    canCreateGroup,
    canExportReport,
    canManageSettings,
    canAssignGroup = canCreateGroup,
    canUpdatePeople = canCreatePeople,
  } = permissions;

  const { openQuickFix } = useIssues();

  // Interactive Roster state
  const [groupQuery, setGroupQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | "issues" | "ready">(
    "all"
  );
  const [sortBy, setSortBy] = useState<
    "badge" | "members_desc" | "members_asc" | "issues"
  >("badge");
  const [printingGroupId, setPrintingGroupId] = useState<string | null>(null);

  const handlePrintGroup = async (groupId: string) => {
    setPrintingGroupId(groupId);
    try {
      await printReportFile(
        `/api/reports/groups/${groupId}/pdf`,
        {},
        isEn ? "Group Roster PDF" : "গ্রুপ PDF"
      );
    } finally {
      setPrintingGroupId(null);
    }
  };

  const resolvedGroupLeaderCount = groupLeaderCount ?? totalGroups;
  const resolvedGroupMemberCount = groupMemberCount ?? totalMembers;
  const resolvedTopLeadership = deputyHeadCount + assistantDeputyHeadCount;
  const resolvedUnassigned =
    unassignedCount ??
    Math.max(
      0,
      totalActivePersonnel -
        resolvedGroupMemberCount -
        resolvedGroupLeaderCount -
        resolvedTopLeadership
    );

  const avgGroupSize =
    totalGroups > 0 ? (totalMembers / totalGroups).toFixed(1) : "0";

  const maxGroupMembers = useMemo(
    () => Math.max(1, ...groupsSummary.map((g) => g.totalMembers)),
    [groupsSummary]
  );

  const groupsNeedingAttentionCount = useMemo(
    () => groupsSummary.filter((g) => g.issueCount > 0).length,
    [groupsSummary]
  );
  const readyGroupsCount = groupsSummary.length - groupsNeedingAttentionCount;

  const filteredGroups = useMemo(() => {
    const q = groupQuery.trim().toLowerCase();
    const list = groupsSummary.filter((grp) => {
      if (statusFilter === "issues" && grp.issueCount === 0) return false;
      if (statusFilter === "ready" && grp.issueCount > 0) return false;
      if (!q) return true;
      return (
        grp.leaderName.toLowerCase().includes(q) ||
        (grp.leaderBadge || "").toLowerCase().includes(q)
      );
    });

    return [...list].sort((a, b) => {
      if (sortBy === "issues") {
        if (a.issueCount !== b.issueCount) return b.issueCount - a.issueCount;
        return compareBadgeNumbers(a.leaderBadge, b.leaderBadge);
      }
      if (sortBy === "members_desc") {
        return b.totalMembers - a.totalMembers;
      }
      if (sortBy === "members_asc") {
        return a.totalMembers - b.totalMembers;
      }
      return compareBadgeNumbers(a.leaderBadge, b.leaderBadge);
    });
  }, [groupsSummary, groupQuery, statusFilter, sortBy]);

  const cycleSort = () => {
    setSortBy((prev) =>
      prev === "badge"
        ? "members_desc"
        : prev === "members_desc"
        ? "members_asc"
        : prev === "members_asc"
        ? "issues"
        : "badge"
    );
  };

  const sortLabel =
    sortBy === "badge"
      ? isEn
        ? "Badge"
        : "ব্যাজ ক্রম"
      : sortBy === "members_desc"
      ? isEn
        ? "Members ↓"
        : "সদস্য ↓"
      : sortBy === "members_asc"
      ? isEn
        ? "Members ↑"
        : "সদস্য ↑"
      : isEn
      ? "Issues first"
      : "ত্রুটি আগে";

  const tierBreakdown = [
    {
      key: "deputy",
      label: isEn ? "Deputy Head" : "উপ-প্রধান",
      colorLabel: isEn ? "Green" : "সবুজ",
      count: deputyHeadCount,
      dotVar: "var(--badge-deputy-dot)",
    },
    {
      key: "asst_deputy",
      label: isEn ? "Asst. Deputy" : "সহ. উপ-প্রধান",
      colorLabel: isEn ? "Yellow" : "হলুদ",
      count: assistantDeputyHeadCount,
      dotVar: "var(--badge-asst-deputy-dot)",
    },
    {
      key: "leader",
      label: isEn ? "Group Leader" : "গ্রুপ লিডার",
      colorLabel: isEn ? "Orange" : "কমলা",
      count: resolvedGroupLeaderCount,
      dotVar: "var(--badge-group-leader-dot)",
    },
    {
      key: "member",
      label: isEn ? "Members" : "সাধারণ সদস্য",
      colorLabel: isEn ? "Red" : "লাল",
      count: resolvedGroupMemberCount,
      dotVar: "var(--badge-member-dot)",
    },
  ];

  const hasFiltersActive = groupQuery.trim().length > 0 || statusFilter !== "all";

  return (
    <div className="space-y-5 pb-10">
      {/* 1. Calm Open Header */}
      <header className="flex flex-col gap-3.5 lg:flex-row lg:items-end lg:justify-between pt-0.5">
        <div className="space-y-1 min-w-0">
          <h1 className="text-xl sm:text-[22px] font-semibold text-foreground leading-snug">
            {reportEvent.eventName}
          </h1>
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs sm:text-[13px] text-muted-foreground">
            <span>
              <span className="font-medium text-foreground">
                {isEn ? "Division:" : "বিভাগ:"}
              </span>{" "}
              {reportEvent.divisionName}
            </span>
            <span className="text-border" aria-hidden="true">
              ·
            </span>
            <span className="inline-flex items-center gap-1.5 font-mono tabular-nums">
              <CalendarIcon
                className="size-3.5 text-muted-foreground"
                aria-hidden="true"
              />
              {formatDisplayDate(reportEvent.reportDate, isEn)}
            </span>
          </div>
        </div>

        {/* Streamlined Action Toolbar */}
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {canCreatePeople && (
            <Button
              size="sm"
              className="h-9 px-3.5"
              nativeButton={false}
              render={
                <Link href="/people?action=new">
                  <AddIcon className="size-4" aria-hidden="true" />
                  <span>{isEn ? "New Ansar" : "নতুন আনসার"}</span>
                </Link>
              }
            />
          )}

          {canCreateGroup && (
            <Button
              size="sm"
              variant="outline"
              className="h-9 px-3"
              nativeButton={false}
              render={
                <Link href="/groups?action=new">
                  <GroupsIcon
                    className="size-3.5 text-muted-foreground"
                    aria-hidden="true"
                  />
                  <span>{isEn ? "New Group" : "নতুন গ্রুপ"}</span>
                </Link>
              }
            />
          )}

          <Button
            size="sm"
            variant="outline"
            className="h-9 px-3"
            nativeButton={false}
            render={
              <Link href="/reports">
                <FileDownloadIcon
                  className="size-3.5 text-muted-foreground"
                  aria-hidden="true"
                />
                <span>{isEn ? "Report Centre" : "রিপোর্ট সেন্টার"}</span>
              </Link>
            }
          />

          <BackupRestoreDropdown canManageSettings={canManageSettings} />

          {canExportReport && (
            <FormatDownloadDropdown
              eventName={reportEvent.eventName}
              divisionName={reportEvent.divisionName}
              reportDate={reportEvent.reportDate}
            />
          )}
        </div>
      </header>

      {/* 2. Immediate Action Strip — Unmistakable, Readable, Zero Truncation */}
      {!step4Done ? (
        <section
          aria-label={isEn ? "Action needed" : "প্রয়োজনীয় পদক্ষেপ"}
          className="rounded-lg border border-[var(--status-warning-border)] bg-[var(--status-warning-bg)] divide-y divide-[var(--status-warning-border)]/70"
        >
          {groupedIssues.map((issue) => {
            const actionLabel = isEn
              ? "Quick fix"
              : issue.actionTextBn.replace(/\s*→$/, "");

            return (
              <div
                key={issue.code}
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 px-4 py-3"
              >
                <div className="flex items-start sm:items-center gap-2.5 min-w-0">
                  <WarningIcon
                    className="size-4 text-[var(--status-warning-dot)] shrink-0 mt-0.5 sm:mt-0"
                    aria-hidden="true"
                  />
                  <p className="text-sm font-medium text-foreground leading-snug">
                    {isEn
                      ? getEnglishIssueSummary(issue.code, issue.count)
                      : issue.summaryBn}
                  </p>
                </div>

                {isValidIssueCategoryCode(issue.code) ? (
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      if (isValidIssueCategoryCode(issue.code)) {
                        openQuickFix(issue.code);
                      }
                    }}
                    className="bg-card border-[var(--status-warning-border)] text-foreground hover:bg-background shrink-0 self-start sm:self-center gap-1"
                  >
                    <span>{actionLabel}</span>
                    <ArrowRightIcon className="size-3.5" aria-hidden="true" />
                  </Button>
                ) : (
                  <Button
                    size="sm"
                    variant="outline"
                    className="bg-card border-[var(--status-warning-border)] text-foreground hover:bg-background shrink-0 self-start sm:self-center gap-1"
                    nativeButton={false}
                    render={
                      <Link href={issue.href}>
                        <span>{actionLabel}</span>
                        <ArrowRightIcon className="size-3.5" aria-hidden="true" />
                      </Link>
                    }
                  />
                )}
              </div>
            );
          })}
        </section>
      ) : step5Done ? (
        <section
          aria-label={isEn ? "Ready to export" : "রিপোর্ট ডাউনলোড প্রস্তুত"}
          className="rounded-lg border border-[var(--status-success-border)] bg-[var(--status-success-bg)] px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5"
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <CheckCircleIcon
              className="size-4 text-[var(--status-success-dot)] shrink-0"
              aria-hidden="true"
            />
            <p className="text-sm font-medium text-foreground">
              {isEn
                ? "All checks passed. Combined and group reports are ready to export."
                : "সব যাচাই সম্পন্ন হয়েছে। সম্মিলিত ও গ্রুপ রিপোর্ট ডাউনলোডের জন্য প্রস্তুত।"}
            </p>
          </div>
          <Button
            size="sm"
            className="shrink-0 self-start sm:self-center gap-1"
            nativeButton={false}
            render={
              <Link href="/reports">
                <span>{isEn ? "Go to Reports" : "রিপোর্ট সেন্টার"}</span>
                <ArrowRightIcon className="size-3.5" aria-hidden="true" />
              </Link>
            }
          />
        </section>
      ) : null}

      {/* 3. Breathable 5-Metric Summary Card */}
      <section
        aria-label={isEn ? "Key metrics" : "প্রধান পরিসংখ্যান"}
        className="rounded-lg border border-border bg-card overflow-hidden"
      >
        <div
          className={`grid grid-cols-2 sm:grid-cols-3 ${
            missingBadgesCount !== undefined ? "xl:grid-cols-5" : "xl:grid-cols-4"
          } divide-y sm:divide-y-0`}
        >
          {/* Active Personnel */}
          <div className="px-4 py-4 sm:px-5 border-r border-border/70 min-w-0">
            <div className="text-xs font-medium text-muted-foreground">
              {isEn ? "Active Ansar" : "সক্রিয় আনসার"}
            </div>
            <div className="mt-1.5 flex items-baseline gap-1.5">
              <span className="text-2xl font-semibold font-mono tabular-nums text-foreground leading-none">
                {fmt(totalActivePersonnel)}
              </span>
              <span className="text-xs text-muted-foreground">
                {isEn ? "persons" : "জন"}
              </span>
            </div>
            <div className="mt-2 text-xs text-muted-foreground font-mono tabular-nums truncate">
              {isEn
                ? `${resolvedGroupMemberCount} mbr · ${resolvedGroupLeaderCount} ldr · ${resolvedTopLeadership} top`
                : `${enToBnDigits(resolvedGroupMemberCount)} সদস্য · ${enToBnDigits(resolvedGroupLeaderCount)} লিডার · ${enToBnDigits(resolvedTopLeadership)} শীর্ষ`}
            </div>
          </div>

          {/* Formed Groups */}
          <div className="px-4 py-4 sm:px-5 sm:border-r border-border/70 min-w-0">
            <div className="text-xs font-medium text-muted-foreground">
              {isEn ? "Formed Groups" : "গঠিত গ্রুপ"}
            </div>
            <div className="mt-1.5 flex items-baseline gap-1.5">
              <span className="text-2xl font-semibold font-mono tabular-nums text-foreground leading-none">
                {fmt(totalGroups)}
              </span>
              <span className="text-xs text-muted-foreground">
                {isEn ? "groups" : "টি"}
              </span>
            </div>
            <div className="mt-2 text-xs text-muted-foreground truncate">
              {groupsNeedingAttentionCount > 0 ? (
                <span className="text-[var(--status-warning)] font-medium">
                  {isEn
                    ? `${groupsNeedingAttentionCount} need review`
                    : `${enToBnDigits(groupsNeedingAttentionCount)}টি যাচাই প্রয়োজন`}
                </span>
              ) : (
                <span className="font-mono tabular-nums">
                  {isEn
                    ? `Avg ${avgGroupSize} mbr/group`
                    : `গড় ${enToBnDigits(avgGroupSize)} জন/গ্রুপ`}
                </span>
              )}
            </div>
          </div>

          {/* Leadership Structure */}
          <div className="px-4 py-4 sm:px-5 border-t sm:border-t-0 xl:border-r border-border/70 min-w-0">
            <div className="text-xs font-medium text-muted-foreground">
              {isEn ? "Leadership Structure" : "শীর্ষ নেতৃত্ব কাঠামো"}
            </div>
            <div className="mt-1.5 flex items-baseline gap-1.5">
              <span className="text-2xl font-semibold font-mono tabular-nums text-foreground leading-none">
                {fmt(resolvedTopLeadership)}
              </span>
              <span className="text-xs text-muted-foreground">
                {isEn ? "leaders" : "জন"}
              </span>
            </div>
            <div className="mt-2 text-xs flex items-center gap-1.5">
              <span
                aria-hidden="true"
                className={`size-1.5 rounded-full shrink-0 ${
                  step2Done
                    ? "bg-[var(--status-success-dot)]"
                    : "bg-[var(--status-warning-dot)]"
                }`}
              />
              <span
                className={
                  step2Done
                    ? "text-muted-foreground truncate"
                    : "text-[var(--status-warning)] font-medium truncate"
                }
              >
                {step2Done
                  ? isEn
                    ? "Deputy Head assigned"
                    : "উপ-প্রধান নির্ধারিত"
                  : isEn
                  ? "Deputy Head missing"
                  : "উপ-প্রধান বাকি"}
              </span>
            </div>
          </div>

          {/* Missing Badges */}
          {missingBadgesCount !== undefined && (
            <div className="px-4 py-4 sm:px-5 border-t sm:border-t border-r xl:border-t-0 border-border/70 min-w-0">
              <div className="text-xs font-medium text-muted-foreground flex items-center justify-between gap-2">
                <span>{isEn ? "Missing Badges" : "মিসিং ব্যাজ"}</span>
                <Link
                  href="/reports"
                  className="text-primary hover:underline font-medium shrink-0"
                >
                  {isEn ? "Audit →" : "অডিট →"}
                </Link>
              </div>
              <div className="mt-1.5 flex items-baseline gap-1.5">
                <span
                  className={`text-2xl font-semibold font-mono tabular-nums leading-none ${
                    missingBadgesCount > 0
                      ? "text-[var(--status-warning)]"
                      : "text-foreground"
                  }`}
                >
                  {fmt(missingBadgesCount)}
                </span>
                <span className="text-xs text-muted-foreground">
                  {isEn ? "gaps" : "টি"}
                </span>
              </div>
              <div className="mt-2 text-xs flex items-center gap-1.5 text-muted-foreground">
                <span
                  aria-hidden="true"
                  className={`size-1.5 rounded-full shrink-0 ${
                    missingBadgesCount === 0
                      ? "bg-[var(--status-success-dot)]"
                      : "bg-[var(--status-warning-dot)]"
                  }`}
                />
                <span className="truncate">
                  {missingBadgesCount === 0
                    ? isEn
                      ? "Continuous sequence"
                      : "ধারাবাহিক ক্রম সম্পূর্ণ"
                    : isEn
                    ? "Sequence gaps detected"
                    : "ক্রমিক ফাঁকা রয়েছে"}
                </span>
              </div>
            </div>
          )}

          {/* Pending Issues */}
          <div className="px-4 py-4 sm:px-5 border-t xl:border-t-0 border-border/70 col-span-2 sm:col-span-1 min-w-0">
            <div className="text-xs font-medium text-muted-foreground flex items-center justify-between gap-2">
              <span>{isEn ? "Pending Issues" : "অমীমাংসিত বিষয়"}</span>
              {resolvedUnassigned > 0 && (
                <Link
                  href="/people?filter=unassigned"
                  className="text-[var(--status-warning)] hover:underline font-mono tabular-nums shrink-0"
                >
                  {isEn
                    ? `${resolvedUnassigned} unassigned`
                    : `${enToBnDigits(resolvedUnassigned)} জন বাকি`}
                </Link>
              )}
            </div>
            <div className="mt-1.5 flex items-baseline gap-1.5">
              <span
                className={`text-2xl font-semibold font-mono tabular-nums leading-none ${
                  step4Done ? "text-foreground" : "text-[var(--status-warning)]"
                }`}
              >
                {fmt(groupedIssues.length)}
              </span>
              <span className="text-xs text-muted-foreground">
                {isEn ? "items" : "টি"}
              </span>
            </div>
            <div className="mt-2 text-xs flex items-center gap-1.5 text-muted-foreground">
              <span
                aria-hidden="true"
                className={`size-1.5 rounded-full shrink-0 ${
                  step4Done
                    ? "bg-[var(--status-success-dot)]"
                    : "bg-[var(--status-warning-dot)]"
                }`}
              />
              <span className="truncate">
                {step4Done
                  ? isEn
                    ? "All checks passed"
                    : "সব যাচাই সম্পন্ন"
                  : isEn
                  ? "Action recommended"
                  : "সমাধান আবশ্যক"}
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* 4. Natural Two-Column Flow: Main Group Roster + Right Status Rail (Single Page Scroll, Zero Nested Scrollbars) */}
      <div className="grid grid-cols-1 xl:grid-cols-[minmax(0,1fr)_340px] gap-5 items-start">
        {/* Main Column: Airy Horizontal-Rule Group Roster Card */}
        <section className="rounded-lg border border-border bg-card overflow-hidden min-w-0">
          {/* Card Header & Inline Controls */}
          <div className="px-4 py-3.5 border-b border-border flex flex-col gap-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-baseline gap-2 min-w-0">
                <h2 className="text-sm font-semibold text-foreground">
                  {isEn ? "Group Roster Matrix" : "গ্রুপ রস্টার ও তদারকি"}
                </h2>
                <span className="font-mono tabular-nums text-xs text-muted-foreground">
                  {`${fmt(filteredGroups.length)} / ${fmt(groupsSummary.length)}`}
                </span>
              </div>

              <Link
                href="/groups"
                className="text-xs font-medium text-primary hover:underline inline-flex items-center gap-1 shrink-0"
              >
                <span>{isEn ? "All Groups" : "সব গ্রুপ"}</span>
                <ArrowRightIcon className="size-3.5" aria-hidden="true" />
              </Link>
            </div>

            {groupsSummary.length > 0 && (
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                {/* Segmented Status Filter */}
                <div
                  role="group"
                  aria-label={isEn ? "Filter groups by status" : "অবস্থা অনুযায়ী ফিল্টার"}
                  className="inline-flex items-center gap-1 p-0.5 rounded-md bg-muted/60 border border-border/60 self-start"
                >
                  <button
                    type="button"
                    onClick={() => setStatusFilter("all")}
                    className={`px-2.5 py-1 rounded-[4px] text-xs font-medium transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                      statusFilter === "all"
                        ? "bg-card text-foreground border border-border/70"
                        : "text-muted-foreground hover:text-foreground border border-transparent"
                    }`}
                  >
                    {isEn ? `All (${groupsSummary.length})` : `সব (${enToBnDigits(groupsSummary.length)})`}
                  </button>
                  {groupsNeedingAttentionCount > 0 && (
                    <button
                      type="button"
                      onClick={() => setStatusFilter("issues")}
                      className={`px-2.5 py-1 rounded-[4px] text-xs font-medium transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                        statusFilter === "issues"
                          ? "bg-card text-[var(--status-warning)] border border-[var(--status-warning-border)]"
                          : "text-[var(--status-warning)] hover:bg-card/60 border border-transparent"
                      }`}
                    >
                      {isEn
                        ? `Review (${groupsNeedingAttentionCount})`
                        : `যাচাই (${enToBnDigits(groupsNeedingAttentionCount)})`}
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setStatusFilter("ready")}
                    className={`px-2.5 py-1 rounded-[4px] text-xs font-medium transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                      statusFilter === "ready"
                        ? "bg-card text-foreground border border-border/70"
                        : "text-muted-foreground hover:text-foreground border border-transparent"
                    }`}
                  >
                    {isEn
                      ? `Ready (${readyGroupsCount})`
                      : `প্রস্তুত (${enToBnDigits(readyGroupsCount)})`}
                  </button>
                </div>

                {/* SearchIcon + Sort */}
                <div className="flex items-center gap-2">
                  <div className="relative flex-1 sm:flex-none sm:w-56">
                    <SearchIcon
                      className="absolute left-2.5 top-1/2 -translate-y-1/2 size-3.5 text-muted-foreground pointer-events-none"
                      aria-hidden="true"
                    />
                    <Input
                      value={groupQuery}
                      onChange={(e) => setGroupQuery(e.target.value)}
                      placeholder={
                        isEn ? "Search leader or badge..." : "লিডার বা ব্যাজ খুঁজুন..."
                      }
                      aria-label={
                        isEn ? "Search group leader or badge" : "গ্রুপ লিডার বা ব্যাজ খুঁজুন"
                      }
                      className="h-8 pl-8 pr-7 text-base sm:text-sm bg-background"
                    />
                    {groupQuery && (
                      <button
                        type="button"
                        onClick={() => setGroupQuery("")}
                        aria-label={isEn ? "Clear search" : "খোঁজ মুছুন"}
                        className="absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-sm"
                      >
                        <CloseIcon className="size-3.5" aria-hidden="true" />
                      </button>
                    )}
                  </div>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={cycleSort}
                    className="h-8 px-2.5 text-xs gap-1.5 shrink-0"
                    title={isEn ? "Change sort order" : "সাজানোর ক্রম পরিবর্তন"}
                  >
                    <SortIcon className="size-3.5 text-muted-foreground" aria-hidden="true" />
                    <span>{sortLabel}</span>
                  </Button>
                </div>
              </div>
            )}
          </div>

          {/* Roster Table (Horizontal rules only — zero vertical Excel cage) */}
          {groupsSummary.length === 0 ? (
            <div className="px-6 py-12 text-center space-y-2.5">
              <p className="text-sm font-medium text-foreground">
                {isEn
                  ? "No active groups formed yet"
                  : "এখনো কোনো সক্রিয় গ্রুপ গঠন করা হয়নি"}
              </p>
              <p className="text-xs text-muted-foreground max-w-sm mx-auto">
                {isEn
                  ? "Assign a Group Leader or create a group to organize Ansar rosters."
                  : "গ্রুপ লিডার নির্ধারণ করে আনসারদের রস্টার প্রস্তুত শুরু করুন।"}
              </p>
              {canCreateGroup && (
                <div className="pt-1">
                  <Button
                    size="sm"
                    variant="outline"
                    nativeButton={false}
                    render={
                      <Link href="/groups?action=new">
                        <AddIcon className="size-3.5" aria-hidden="true" />
                        <span>
                          {isEn ? "Create First Group" : "প্রথম গ্রুপ তৈরি করুন"}
                        </span>
                      </Link>
                    }
                  />
                </div>
              )}
            </div>
          ) : filteredGroups.length === 0 ? (
            <div className="px-6 py-12 text-center space-y-2.5">
              <p className="text-sm text-muted-foreground">
                {isEn
                  ? "No matching groups found"
                  : "কোনো মিল থাকা গ্রুপ পাওয়া যায়নি"}
              </p>
              {hasFiltersActive && (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setGroupQuery("");
                    setStatusFilter("all");
                  }}
                >
                  {isEn ? "Reset Filters" : "ফিল্টার রিসেট"}
                </Button>
              )}
            </div>
          ) : (
            <Table>
              <TableHeader className="bg-muted/35">
                <TableRow className="hover:bg-transparent border-b border-border">
                  <TableHead className="w-12 text-center border-r-0 pl-4">#</TableHead>
                  <TableHead className="border-r-0">
                    {isEn ? "Group Leader" : "গ্রুপ লিডার"}
                  </TableHead>
                  <TableHead className="w-28 border-r-0">
                    {isEn ? "Badge" : "ব্যাজ নং"}
                  </TableHead>
                  <TableHead className="w-28 border-r-0">
                    {isEn ? "Status" : "অবস্থা"}
                  </TableHead>
                  <TableHead className="w-36 text-right border-r-0">
                    {isEn ? "Members" : "সদস্য"}
                  </TableHead>
                  <TableHead className="w-24 text-right border-r-0 pr-4">
                    {isEn ? "Actions" : "পদক্ষেপ"}
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredGroups.map((grp, idx) => {
                  const hasIssues = grp.issueCount > 0;
                  const barPct = Math.max(
                    8,
                    Math.round((grp.totalMembers / maxGroupMembers) * 100)
                  );
                  return (
                    <TableRow
                      key={grp.groupId}
                      className="group border-b border-border/60 last:border-b-0 hover:bg-muted/35 transition-colors"
                    >
                      <TableCell className="text-center font-mono tabular-nums text-xs text-muted-foreground border-r-0 pl-4 py-2.5">
                        {fmt(idx + 1)}
                      </TableCell>
                      <TableCell className="border-r-0 py-2.5">
                        <Link
                          href={`/groups/${grp.groupId}`}
                          className="font-medium text-foreground hover:text-primary transition-colors block truncate max-w-[300px]"
                        >
                          {grp.leaderName}
                        </Link>
                      </TableCell>
                      <TableCell className="border-r-0 py-2.5">
                        {grp.leaderBadge ? (
                          <span className="font-mono tabular-nums text-xs font-medium px-2 py-0.5 rounded-sm border border-[var(--badge-group-leader-border)] bg-[var(--badge-group-leader-bg)] text-[var(--badge-group-leader)]">
                            {grp.leaderBadge}
                          </span>
                        ) : (
                          <span className="text-muted-foreground">—</span>
                        )}
                      </TableCell>
                      <TableCell className="border-r-0 py-2.5">
                        <span className="inline-flex items-center gap-1.5 text-xs font-medium">
                          <span
                            aria-hidden="true"
                            className={`size-1.5 rounded-full shrink-0 ${
                              hasIssues
                                ? "bg-[var(--status-warning-dot)]"
                                : "bg-[var(--status-success-dot)]"
                            }`}
                          />
                          <span
                            className={
                              hasIssues
                                ? "text-[var(--status-warning)]"
                                : "text-foreground/80"
                            }
                          >
                            {hasIssues
                              ? isEn
                                ? `${grp.issueCount} issue(s)`
                                : `${enToBnDigits(grp.issueCount)}টি ত্রুটি`
                              : isEn
                              ? "Ready"
                              : "প্রস্তুত"}
                          </span>
                        </span>
                      </TableCell>
                      <TableCell className="text-right border-r-0 py-2.5">
                        <div className="flex items-center justify-end gap-2.5">
                          <div
                            className="hidden sm:block w-16 h-1.5 rounded-full bg-muted overflow-hidden"
                            aria-hidden="true"
                          >
                            <div
                              className="h-full rounded-full bg-primary/70"
                              style={{ width: `${barPct}%` }}
                            />
                          </div>
                          <span className="font-mono tabular-nums text-xs font-medium text-foreground w-7 text-right">
                            {fmt(grp.totalMembers)}
                          </span>
                        </div>
                      </TableCell>
                      <TableCell className="text-right border-r-0 pr-4 py-2.5">
                        <div className="inline-flex items-center justify-end gap-1">
                          {canExportReport && (
                            <>
                              <button
                                type="button"
                                disabled={printingGroupId !== null}
                                onClick={() => void handlePrintGroup(grp.groupId)}
                                title={isEn ? "Print Group Roster" : "গ্রুপ তালিকা প্রিন্ট"}
                                aria-label={
                                  isEn
                                    ? `Print roster for ${grp.leaderName}`
                                    : `${grp.leaderName} প্রিন্ট`
                                }
                                className="inline-flex items-center justify-center size-7 rounded-md text-muted-foreground hover:text-foreground hover:bg-muted transition-colors disabled:opacity-40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                              >
                                {printingGroupId === grp.groupId ? (
                                  <SpinnerIcon className="size-3.5 animate-spin" aria-hidden="true" />
                                ) : (
                                  <PrinterIcon className="size-3.5" aria-hidden="true" />
                                )}
                              </button>
                              <a
                                href={`/api/reports/groups/${grp.groupId}/pdf`}
                                title={isEn ? "Download Group PDF" : "গ্রুপ PDF ডাউনলোড"}
                                aria-label={
                                  isEn
                                    ? `Download PDF for ${grp.leaderName}`
                                    : `${grp.leaderName} PDF ডাউনলোড`
                                }
                                className="inline-flex items-center justify-center size-7 rounded-md text-muted-foreground hover:text-foreground hover:bg-muted transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                              >
                                <DownloadIcon className="size-3.5" aria-hidden="true" />
                              </a>
                            </>
                          )}
                          <Link
                            href={`/groups/${grp.groupId}`}
                            aria-label={grp.leaderName}
                            className="inline-flex items-center justify-center size-7 rounded-md text-muted-foreground hover:text-foreground hover:bg-muted transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                          >
                            <ChevronRightIcon className="size-4" aria-hidden="true" />
                          </Link>
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          )}

          {groupsSummary.length > 0 && (
            <div className="px-4 py-2.5 border-t border-border/70 bg-muted/20 flex items-center justify-between text-xs text-muted-foreground font-mono tabular-nums">
              <span>
                {isEn
                  ? `Showing ${filteredGroups.length} of ${groupsSummary.length} groups`
                  : `${enToBnDigits(groupsSummary.length)}টির মধ্যে ${enToBnDigits(filteredGroups.length)}টি গ্রুপ`}
              </span>
              <span className="font-sans">
                {isEn
                  ? `Avg ${avgGroupSize} members/group`
                  : `গড় ${enToBnDigits(avgGroupSize)} জন/গ্রুপ`}
              </span>
            </div>
          )}
        </section>

        {/* Secondary Column (340px): Sticky Status Rail — No inner scrollbar */}
        <aside className="space-y-4 min-w-0 xl:sticky xl:top-3 xl:self-start">
          {/* Report Readiness Card */}
          <section className="rounded-lg border border-border bg-card overflow-hidden">
            <div className="px-4 py-3.5 border-b border-border space-y-2.5">
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="font-semibold text-foreground text-sm">
                  {isEn ? "Report Readiness Progress" : "রিপোর্ট প্রস্তুতি অগ্রগতি"}
                </span>
                <span className="font-mono tabular-nums text-muted-foreground">
                  <strong className="text-foreground font-semibold">
                    {isEn
                      ? `${stepsCompletedCount}/5`
                      : `${enToBnDigits(stepsCompletedCount)}/৫`}
                  </strong>{" "}
                  ({isEn ? `${progressPercent}%` : `${enToBnDigits(progressPercent)}%`})
                </span>
              </div>
              <Progress value={progressPercent} />
            </div>

            <div className="px-4 py-2 bg-muted/25 border-b border-border/70 text-xs font-medium text-muted-foreground">
              {isEn ? "Report Readiness Checklist" : "রিপোর্ট প্রস্তুতি চেকলিস্ট"}
            </div>

            <div className="divide-y divide-border/60">
              {/* Step 1 */}
              <div className="px-4 py-2.5 flex items-center justify-between gap-2 text-xs sm:text-[13px]">
                <div className="flex items-center gap-2.5 min-w-0">
                  {step1Done ? (
                    <CheckCircleIcon
                      className="size-4 text-[var(--status-success-dot)] shrink-0"
                      aria-hidden="true"
                    />
                  ) : (
                    <CircleIcon
                      className="size-4 text-muted-foreground shrink-0"
                      aria-hidden="true"
                    />
                  )}
                  <span
                    className={
                      step1Done
                        ? "text-muted-foreground"
                        : "font-medium text-foreground"
                    }
                  >
                    {step1Done
                      ? isEn
                        ? `1. Roster Added (${totalActivePersonnel})`
                        : `১. তালিকা যোগ (${enToBnDigits(totalActivePersonnel)} জন)`
                      : isEn
                      ? "1. Add Roster"
                      : "১. তালিকা যোগ করুন"}
                  </span>
                </div>
                {!step1Done && canCreatePeople && (
                  <Link
                    href="/people?action=new"
                    className={buttonVariants({ variant: "outline", size: "xs" })}
                  >
                    {isEn ? "Add" : "যোগ"}
                  </Link>
                )}
              </div>

              {/* Step 2 */}
              <div className="px-4 py-2.5 flex items-center justify-between gap-2 text-xs sm:text-[13px]">
                <div className="flex items-center gap-2.5 min-w-0">
                  {step2Done ? (
                    <CheckCircleIcon
                      className="size-4 text-[var(--status-success-dot)] shrink-0"
                      aria-hidden="true"
                    />
                  ) : (
                    <WarningIcon
                      className="size-4 text-[var(--status-warning-dot)] shrink-0"
                      aria-hidden="true"
                    />
                  )}
                  <span
                    className={
                      step2Done
                        ? "text-muted-foreground"
                        : "font-medium text-foreground"
                    }
                  >
                    {step2Done
                      ? isEn
                        ? "2. Deputy Chief Assigned"
                        : "২. উপ-প্রধান নির্ধারিত"
                      : isEn
                      ? "2. Assign Deputy Chief"
                      : "২. উপ-প্রধান দিন"}
                  </span>
                </div>
                {!step2Done && (
                  <Link
                    href="/people"
                    className={buttonVariants({ variant: "outline", size: "xs" })}
                  >
                    {isEn ? "Assign" : "পদবি"}
                  </Link>
                )}
              </div>

              {/* Step 3 */}
              <div className="px-4 py-2.5 flex items-center justify-between gap-2 text-xs sm:text-[13px]">
                <div className="flex items-center gap-2.5 min-w-0">
                  {step3Done ? (
                    <CheckCircleIcon
                      className="size-4 text-[var(--status-success-dot)] shrink-0"
                      aria-hidden="true"
                    />
                  ) : (
                    <CircleIcon
                      className="size-4 text-muted-foreground shrink-0"
                      aria-hidden="true"
                    />
                  )}
                  <span
                    className={
                      step3Done
                        ? "text-muted-foreground"
                        : "font-medium text-foreground"
                    }
                  >
                    {step3Done
                      ? isEn
                        ? `3. ${totalGroups} Groups Formed`
                        : `৩. ${enToBnDigits(totalGroups)}টি গ্রুপ তৈরি`
                      : isEn
                      ? "3. Form Groups"
                      : "৩. গ্রুপ তৈরি করুন"}
                  </span>
                </div>
                {!step3Done && canCreateGroup && (
                  <Link
                    href="/groups?action=new"
                    className={buttonVariants({ variant: "outline", size: "xs" })}
                  >
                    {isEn ? "Create" : "তৈরি"}
                  </Link>
                )}
              </div>

              {/* Step 4 */}
              <div className="px-4 py-2.5 space-y-2 text-xs sm:text-[13px]">
                <div className="flex items-center gap-2.5 min-w-0">
                  {step4Done ? (
                    <CheckCircleIcon
                      className="size-4 text-[var(--status-success-dot)] shrink-0"
                      aria-hidden="true"
                    />
                  ) : (
                    <WarningIcon
                      className="size-4 text-[var(--status-warning-dot)] shrink-0"
                      aria-hidden="true"
                    />
                  )}
                  <span
                    className={
                      step4Done
                        ? "text-muted-foreground"
                        : "font-medium text-foreground"
                    }
                  >
                    {step4Done
                      ? isEn
                        ? "4. No Issues"
                        : "৪. কোনো ত্রুটি নেই"
                      : isEn
                      ? `4. Warnings (${groupedIssues.length})`
                      : `৪. ত্রুটি সমাধান (${enToBnDigits(groupedIssues.length)})`}
                  </span>
                </div>
              </div>

              {/* Step 5 */}
              <div className="px-4 py-2.5 flex items-center justify-between gap-2 text-xs sm:text-[13px]">
                <div className="flex items-center gap-2.5 min-w-0">
                  {step5Done ? (
                    <CheckCircleIcon
                      className="size-4 text-[var(--status-success-dot)] shrink-0"
                      aria-hidden="true"
                    />
                  ) : (
                    <CircleIcon
                      className="size-4 text-muted-foreground shrink-0"
                      aria-hidden="true"
                    />
                  )}
                  <span className="font-medium text-foreground">
                    {step5Done
                      ? isEn
                        ? "5. Ready for Export"
                        : "৫. ডাউনলোড প্রস্তুত"
                      : isEn
                      ? "5. Report Export"
                      : "৫. রিপোর্ট ডাউনলোড"}
                  </span>
                </div>
                <Button
                  variant={step5Done ? "default" : "outline"}
                  size="xs"
                  nativeButton={false}
                  render={
                    <Link href="/reports">
                      <span>
                        {step5Done
                          ? isEn
                            ? "Export"
                            : "ডাউনলোড"
                          : isEn
                          ? "Open"
                          : "দেখুন"}
                      </span>
                    </Link>
                  }
                />
              </div>
            </div>
          </section>

          {/* Badge Tier Breakdown Card */}
          <section className="rounded-lg border border-border bg-card overflow-hidden">
            <div className="px-4 py-3 border-b border-border flex items-center justify-between">
              <h3 className="text-sm font-semibold text-foreground">
                {isEn ? "Badge Tier Breakdown" : "ব্যাজ স্তর বিভাজন"}
              </h3>
              <span className="font-mono tabular-nums text-xs text-muted-foreground">
                {fmt(totalActivePersonnel)}
              </span>
            </div>

            {/* Proportional Segmented Bar */}
            {totalActivePersonnel > 0 && (
              <div className="px-4 pt-3 pb-1">
                <div
                  className="flex h-2 w-full overflow-hidden rounded-full bg-muted gap-0.5"
                  aria-hidden="true"
                >
                  {tierBreakdown.map((tier) => {
                    if (tier.count <= 0) return null;
                    const widthPct = Math.max(
                      1.5,
                      (tier.count / totalActivePersonnel) * 100
                    );
                    return (
                      <div
                        key={tier.key}
                        className="h-full first:rounded-l-full last:rounded-r-full"
                        style={{
                          width: `${widthPct}%`,
                          backgroundColor: tier.dotVar,
                        }}
                      />
                    );
                  })}
                </div>
              </div>
            )}

            <div className="divide-y divide-border/50">
              {tierBreakdown.map((tier) => {
                const pct =
                  totalActivePersonnel > 0
                    ? Math.round((tier.count / totalActivePersonnel) * 100)
                    : 0;
                return (
                  <div
                    key={tier.key}
                    className="px-4 py-2.5 flex items-center justify-between gap-2 text-xs"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        aria-hidden="true"
                        className="size-2 rounded-full shrink-0"
                        style={{ backgroundColor: tier.dotVar }}
                      />
                      <span className="text-foreground font-medium">
                        {tier.label}
                      </span>
                      <span className="text-muted-foreground">
                        · {tier.colorLabel}
                      </span>
                    </div>
                    <div className="flex items-center gap-2.5 font-mono tabular-nums shrink-0">
                      <span className="font-semibold text-foreground">
                        {fmt(tier.count)}
                      </span>
                      <span className="text-muted-foreground w-8 text-right">
                        {fmt(pct)}%
                      </span>
                    </div>
                  </div>
                );
              })}

              {resolvedUnassigned > 0 && (
                <Link
                  href="/people?filter=unassigned"
                  className="px-4 py-2.5 flex items-center justify-between gap-2 text-xs bg-[var(--status-warning-bg)] text-[var(--status-warning)] hover:opacity-90 transition-opacity"
                >
                  <span className="font-medium">
                    {isEn ? "Unassigned Ansar" : "গ্রুপবিহীন আনসার"}
                  </span>
                  <span className="font-mono tabular-nums font-semibold inline-flex items-center gap-1">
                    {fmt(resolvedUnassigned)}
                    <ArrowRightIcon className="size-3" aria-hidden="true" />
                  </span>
                </Link>
              )}
            </div>
          </section>

          {/* Recent Snapshots Card */}
          {recentRuns.length > 0 && (
            <section className="rounded-lg border border-border bg-card overflow-hidden">
              <div className="px-4 py-3 border-b border-border flex items-center justify-between">
                <h3 className="text-sm font-semibold text-foreground inline-flex items-center gap-1.5">
                  <HistoryIcon
                    className="size-3.5 text-muted-foreground"
                    aria-hidden="true"
                  />
                  {isEn ? "Recent Snapshots" : "সাম্প্রতিক রিপোর্ট"}
                </h3>
                <Link
                  href="/reports/history"
                  className="text-xs font-medium text-primary hover:underline"
                >
                  {isEn ? "All →" : "সব →"}
                </Link>
              </div>
              <div className="divide-y divide-border/60">
                {recentRuns.map((run) => (
                  <Link
                    key={run.id}
                    href={`/reports/history/${run.id}`}
                    className="flex items-start justify-between gap-3 px-4 py-3 hover:bg-muted/35 transition-colors text-xs"
                  >
                    <div className="min-w-0 space-y-0.5">
                      <div className="font-medium text-foreground leading-snug line-clamp-2">
                        {run.eventName}
                      </div>
                      <div className="text-muted-foreground font-mono tabular-nums text-[11px]">
                        {new Date(run.createdAt).toLocaleString(
                          isEn ? "en-GB" : "bn-BD",
                          {
                            month: "short",
                            day: "numeric",
                            hour: "2-digit",
                            minute: "2-digit",
                          }
                        )}
                      </div>
                    </div>
                    <Badge
                      variant="secondary"
                      className="font-mono tabular-nums shrink-0 mt-0.5"
                    >
                      {fmt(run.rowCount)} {isEn ? "rows" : "জন"}
                    </Badge>
                  </Link>
                ))}
              </div>
            </section>
          )}
        </aside>
      </div>
    </div>
  );
}
