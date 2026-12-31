"use client";

import Link from "next/link";
import {
  CheckCircle2,
  AlertTriangle,
  Circle,
  Plus,
  UsersRound,
  FileDown,
  Calendar,
  ChevronRight,
  ArrowRight,
  History,
} from "lucide-react";
import { useI18n } from "@/lib/i18n";
import { formatIsoToBnDate } from "@/features/reports/schemas/report-export-schema";
import { enToBnDigits } from "@/domain/reports/badge-type-mapper";
import { Button, buttonVariants } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import {
  Card,
  CardHeader,
  CardTitle,
  CardContent,
} from "@/components/ui/card";
import { FormatDownloadDropdown } from "./format-download-dropdown";
import { BackupRestoreDropdown } from "./backup-restore-dropdown";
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
  };
  missingBadgesCount?: number;
  groupsSummary?: DashboardGroupSummaryItem[];
  recentRuns?: DashboardRecentRunItem[];
}

function getEnglishIssueSummary(code: string, count: number): string {
  switch (code) {
    case "UNASSIGNED_ACTIVE_PERSONNEL":
      return `${count} personnel not assigned to any group`;
    case "MISSING_DEPUTY_HEAD":
      return "Deputy Head designation is required";
    case "MISSING_ASSISTANT_LEADER":
      return `${count} group(s) missing assistant leader`;
    case "MISSING_BADGE":
      return `${count} personnel missing badge number`;
    case "DUPLICATE_BADGE":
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
  const { locale } = useI18n();
  const isEn = locale === "en";

  const {
    canCreatePeople,
    canCreateGroup,
    canExportReport,
    canManageSettings,
  } = permissions;

  // Sort groups so groups needing attention surface first, then natural order
  const prioritizedGroups = [...groupsSummary]
    .sort((a, b) => {
      if (a.issueCount > 0 && b.issueCount === 0) return -1;
      if (a.issueCount === 0 && b.issueCount > 0) return 1;
      return 0;
    })
    .slice(0, 8);

  const groupsNeedingAttentionCount = groupsSummary.filter(
    (g) => g.issueCount > 0
  ).length;

  return (
    <div className="space-y-5 pb-8">
      {/* Executive Event Command & Baseline-Aligned KPI Card */}
      <Card>
        <CardContent className="p-5 space-y-5">
          {/* Row 1: Event Identification + Uniform h-8 Action Bar (1 Primary CTA) */}
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 border-b border-border pb-4">
            <div className="space-y-1">
              <h1 className="text-xl font-semibold text-foreground text-balance leading-snug">
                {reportEvent.eventName}
              </h1>
              <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                <span className="font-medium text-foreground">
                  {isEn ? "Division:" : "বিভাগ:"}
                </span>
                <span>{reportEvent.divisionName}</span>
                <span className="text-border" aria-hidden="true">
                  ·
                </span>
                <span className="inline-flex items-center gap-1.5 font-mono tabular-nums">
                  <Calendar
                    className="size-3.5 text-muted-foreground"
                    aria-hidden="true"
                  />
                  {formatDisplayDate(reportEvent.reportDate, isEn)}
                </span>
              </div>
            </div>

            {/* Uniform h-8 (32px) Toolbar — 1 Filled Primary Action, Quiet Neutral Peers */}
            <div className="flex flex-wrap items-center gap-2">
              {canCreatePeople && (
                <Button
                  size="sm"
                  nativeButton={false}
                  render={
                    <Link href="/people?action=new">
                      <Plus className="size-3.5" aria-hidden="true" />
                      <span>{isEn ? "New Personnel" : "নতুন আনসার"}</span>
                    </Link>
                  }
                />
              )}

              {canCreateGroup && (
                <Button
                  size="sm"
                  variant="outline"
                  nativeButton={false}
                  render={
                    <Link href="/groups?action=new">
                      <UsersRound
                        className="size-3.5 text-muted-foreground"
                        aria-hidden="true"
                      />
                      <span>{isEn ? "New Group" : "নতুন গ্রুপ"}</span>
                    </Link>
                  }
                />
              )}

              <BackupRestoreDropdown canManageSettings={canManageSettings} />

              <Button
                size="sm"
                variant="outline"
                nativeButton={false}
                render={
                  <Link href="/reports">
                    <FileDown
                      className="size-3.5 text-muted-foreground"
                      aria-hidden="true"
                    />
                    <span>{isEn ? "Report Centre" : "রিপোর্ট সেন্টার"}</span>
                  </Link>
                }
              />

              {canExportReport && (
                <FormatDownloadDropdown
                  eventName={reportEvent.eventName}
                  divisionName={reportEvent.divisionName}
                  reportDate={reportEvent.reportDate}
                />
              )}
            </div>
          </div>

          {/* Row 2: 5-Column Baseline-Aligned Typography-First KPI Ledger */}
          <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-5 gap-x-4 gap-y-4 xl:gap-x-0 xl:gap-y-0 xl:divide-x xl:divide-border">
            {/* KPI 1: Active Personnel */}
            <div className="space-y-1 xl:pr-5 min-w-0">
              <div className="text-xs font-medium text-muted-foreground">
                {isEn ? "Active Personnel" : "সক্রিয় আনসার"}
              </div>
              <div className="text-2xl font-semibold font-mono tabular-nums text-foreground leading-none pt-0.5">
                {isEn ? totalActivePersonnel : enToBnDigits(totalActivePersonnel)}
                <span className="text-xs font-normal text-muted-foreground ml-1.5 font-sans">
                  {isEn ? "persons" : "জন"}
                </span>
              </div>
              <div className="text-xs text-muted-foreground pt-0.5">
                {isEn
                  ? `${totalMembers} in active groups`
                  : `${enToBnDigits(totalMembers)} জন গ্রুপভুক্ত`}
              </div>
            </div>

            {/* KPI 2: Formed Groups */}
            <div className="space-y-1 xl:px-5 min-w-0">
              <div className="text-xs font-medium text-muted-foreground">
                {isEn ? "Formed Groups" : "গঠিত গ্রুপ"}
              </div>
              <div className="text-2xl font-semibold font-mono tabular-nums text-foreground leading-none pt-0.5">
                {isEn ? totalGroups : enToBnDigits(totalGroups)}
                <span className="text-xs font-normal text-muted-foreground ml-1.5 font-sans">
                  {isEn ? "groups" : "টি"}
                </span>
              </div>
              <div className="text-xs text-muted-foreground pt-0.5">
                {groupsNeedingAttentionCount > 0 ? (
                  <span className="text-[var(--status-warning)] font-medium">
                    {isEn
                      ? `${groupsNeedingAttentionCount} need review`
                      : `${enToBnDigits(groupsNeedingAttentionCount)}টি যাচাই প্রয়োজন`}
                  </span>
                ) : (
                  <span>
                    {isEn ? "Active roster units" : "সক্রিয় রোস্টার ইউনিট"}
                  </span>
                )}
              </div>
            </div>

            {/* KPI 3: Leadership Structure */}
            <div className="space-y-1 xl:px-5 min-w-0">
              <div className="text-xs font-medium text-muted-foreground">
                {isEn ? "Leadership Structure" : "শীর্ষ নেতৃত্ব কাঠামো"}
              </div>
              <div className="text-2xl font-semibold font-mono tabular-nums text-foreground leading-none pt-0.5">
                {isEn
                  ? deputyHeadCount + assistantDeputyHeadCount
                  : enToBnDigits(deputyHeadCount + assistantDeputyHeadCount)}
                <span className="text-xs font-normal text-muted-foreground ml-1.5 font-sans">
                  {isEn ? "leaders" : "জন"}
                </span>
              </div>
              <div className="text-xs flex items-center gap-1.5 pt-0.5">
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
                      ? "text-muted-foreground"
                      : "text-[var(--status-warning)] font-medium"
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

            {/* KPI 4: Missing Badges */}
            {missingBadgesCount !== undefined && (
              <div className="space-y-1 xl:px-5 min-w-0">
                <div className="text-xs font-medium text-muted-foreground flex items-center justify-between gap-2">
                  <span>{isEn ? "Missing Badges" : "মিসিং ব্যাজ"}</span>
                  <Link
                    href="/reports"
                    className="text-primary hover:underline text-xs font-sans font-medium"
                  >
                    {isEn ? "Audit →" : "অডিট →"}
                  </Link>
                </div>
                <div
                  className={`text-2xl font-semibold font-mono tabular-nums leading-none pt-0.5 ${
                    missingBadgesCount > 0
                      ? "text-[var(--status-warning)]"
                      : "text-foreground"
                  }`}
                >
                  {isEn ? missingBadgesCount : enToBnDigits(missingBadgesCount)}
                  <span className="text-xs font-normal text-muted-foreground ml-1.5 font-sans">
                    {isEn ? "gaps" : "টি"}
                  </span>
                </div>
                <div className="text-xs text-muted-foreground flex items-center gap-1.5 pt-0.5">
                  <span
                    aria-hidden="true"
                    className={`size-1.5 rounded-full shrink-0 ${
                      missingBadgesCount === 0
                        ? "bg-[var(--status-success-dot)]"
                        : "bg-[var(--status-warning-dot)]"
                    }`}
                  />
                  <span>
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

            {/* KPI 5: Pending Issues */}
            <div className="space-y-1 col-span-2 sm:col-span-1 lg:pl-5">
              <div className="text-xs font-medium text-muted-foreground">
                {isEn ? "Pending Issues" : "অমীমাংসিত বিষয়"}
              </div>
              <div
                className={`text-2xl font-semibold font-mono tabular-nums leading-none pt-0.5 ${
                  step4Done ? "text-foreground" : "text-[var(--status-warning)]"
                }`}
              >
                {isEn ? groupedIssues.length : enToBnDigits(groupedIssues.length)}
                <span className="text-xs font-normal text-muted-foreground ml-1.5 font-sans">
                  {isEn ? "items" : "টি"}
                </span>
              </div>
              <div className="text-xs text-muted-foreground flex items-center gap-1.5 pt-0.5">
                <span
                  aria-hidden="true"
                  className={`size-1.5 rounded-full shrink-0 ${
                    step4Done
                      ? "bg-[var(--status-success-dot)]"
                      : "bg-[var(--status-warning-dot)]"
                  }`}
                />
                <span>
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

          {/* Row 3: Compact Horizontal Readiness Strip */}
          <div className="flex flex-col sm:flex-row sm:items-center gap-3 pt-3.5 border-t border-border">
            <div className="flex items-center justify-between sm:justify-start gap-3 text-xs font-medium shrink-0">
              <span className="text-foreground">
                {isEn ? "Report Readiness Progress" : "রিপোর্ট প্রস্তুতি অগ্রগতি"}
              </span>
              <span className="text-muted-foreground font-mono tabular-nums">
                <strong className="text-foreground font-semibold">
                  {isEn
                    ? `${stepsCompletedCount}/5`
                    : `${enToBnDigits(stepsCompletedCount)}/৫`}
                </strong>{" "}
                ({isEn ? `${progressPercent}%` : `${enToBnDigits(progressPercent)}%`})
              </span>
            </div>
            <div className="flex-1">
              <Progress value={progressPercent} />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Live 2-Column Operational Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left Column (7 cols): Live Group Roster Ledger & Attention Queue */}
        <Card className="lg:col-span-7">
          <CardHeader className="px-5 py-4 border-b border-border flex flex-row items-center justify-between gap-2">
            <div>
              <CardTitle className="text-base font-semibold">
                {isEn ? "Group Roster Overview" : "গ্রুপ রস্টার ও তদারকি"}
              </CardTitle>
              <p className="text-xs text-muted-foreground mt-0.5">
                {groupsNeedingAttentionCount > 0
                  ? isEn
                    ? `${groupsNeedingAttentionCount} group(s) prioritized for missing assistant or badges`
                    : `সহকারী লিডার বা ব্যাজ বাকি থাকা ${enToBnDigits(groupsNeedingAttentionCount)}টি গ্রুপ উপরে দেখানো হচ্ছে`
                  : isEn
                  ? "Direct jump to active group rosters"
                  : "সক্রিয় গ্রুপগুলোর সদস্য সংখ্যা ও প্রস্তুতির সংক্ষিপ্ত তালিকা"}
              </p>
            </div>
            <Link
              href="/groups"
              className="text-xs font-medium text-primary hover:underline inline-flex items-center gap-1 shrink-0"
            >
              <span>{isEn ? "All Groups" : "সব গ্রুপ"}</span>
              <ArrowRight className="size-3.5" aria-hidden="true" />
            </Link>
          </CardHeader>

          <CardContent className="p-0">
            {prioritizedGroups.length === 0 ? (
              <div className="p-8 text-center space-y-2.5">
                <p className="text-[13px] font-medium text-foreground">
                  {isEn
                    ? "No active groups formed yet"
                    : "এখনো কোনো সক্রিয় গ্রুপ গঠন করা হয়নি"}
                </p>
                <p className="text-xs text-muted-foreground max-w-sm mx-auto">
                  {isEn
                    ? "Assign a Group Leader or create a group to organize personnel rosters."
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
                          <Plus className="size-3.5" aria-hidden="true" />
                          <span>{isEn ? "Create First Group" : "প্রথম গ্রুপ তৈরি করুন"}</span>
                        </Link>
                      }
                    />
                  </div>
                )}
              </div>
            ) : (
              <div className="divide-y divide-border">
                {prioritizedGroups.map((grp) => {
                  const hasIssues = grp.issueCount > 0;
                  return (
                    <Link
                      key={grp.groupId}
                      href={`/groups/${grp.groupId}`}
                      className="flex items-center justify-between gap-3 px-5 py-2.5 hover:bg-muted/50 transition-colors group"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span
                          aria-hidden="true"
                          className={`size-2 rounded-full shrink-0 ${
                            hasIssues
                              ? "bg-[var(--status-warning-dot)]"
                              : "bg-[var(--status-success-dot)]"
                          }`}
                        />
                        {grp.leaderBadge && (
                          <span className="font-mono tabular-nums text-xs font-semibold px-1.5 py-0.5 rounded-sm border border-[var(--badge-group-leader-border)] bg-[var(--badge-group-leader-bg)] text-[var(--badge-group-leader)] shrink-0">
                            {grp.leaderBadge}
                          </span>
                        )}
                        <span className="text-[13.5px] font-medium text-foreground truncate group-hover:text-primary transition-colors">
                          {grp.leaderName}
                        </span>
                      </div>

                      <div className="flex items-center gap-3 shrink-0">
                        {hasIssues ? (
                          <Badge variant="warning" className="text-xs">
                            {isEn
                              ? `${grp.issueCount} issue(s)`
                              : `${enToBnDigits(grp.issueCount)}টি ত্রুটি`}
                          </Badge>
                        ) : (
                          <span className="text-xs text-muted-foreground hidden sm:inline">
                            {isEn ? "Ready" : "প্রস্তুত"}
                          </span>
                        )}
                        <span className="font-mono tabular-nums text-xs text-muted-foreground w-14 text-right">
                          {isEn
                            ? `${grp.totalMembers} mbr`
                            : `${enToBnDigits(grp.totalMembers)} জন`}
                        </span>
                        <ChevronRight
                          className="size-4 text-muted-foreground/60 group-hover:text-foreground transition-colors"
                          aria-hidden="true"
                        />
                      </div>
                    </Link>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Right Column (5 cols): Compact Readiness Checklist + Recent Snapshots */}
        <div className="lg:col-span-5 space-y-5">
          {/* Compact 5-Step Readiness Checklist */}
          <Card>
            <CardHeader className="px-5 py-4 border-b border-border">
              <CardTitle className="text-base font-semibold flex items-center justify-between gap-2">
                <span>
                  {isEn
                    ? "Report Readiness Checklist"
                    : "রিপোর্ট প্রস্তুতি চেকলিস্ট"}
                </span>
                <Badge variant={step5Done ? "success" : "secondary"}>
                  {step5Done
                    ? isEn
                      ? "All Clear"
                      : "সব ঠিক আছে"
                    : isEn
                    ? `${5 - stepsCompletedCount} left`
                    : `${enToBnDigits(5 - stepsCompletedCount)}টি বাকি`}
                </Badge>
              </CardTitle>
            </CardHeader>

            <CardContent className="p-0 divide-y divide-border">
              {/* Step 1 */}
              <div className="px-5 py-3 flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 min-w-0">
                  {step1Done ? (
                    <CheckCircle2
                      className="size-4 text-[var(--status-success-dot)] shrink-0"
                      aria-hidden="true"
                    />
                  ) : (
                    <Circle
                      className="size-4 text-muted-foreground shrink-0"
                      aria-hidden="true"
                    />
                  )}
                  <span
                    className={`text-[13px] truncate ${
                      step1Done
                        ? "text-muted-foreground"
                        : "font-medium text-foreground"
                    }`}
                  >
                    {step1Done
                      ? isEn
                        ? `1. Personnel Roster Added (${totalActivePersonnel})`
                        : `১. আনসার তালিকা যোগ হয়েছে (${enToBnDigits(totalActivePersonnel)} জন)`
                      : isEn
                      ? "1. Add Personnel Roster"
                      : "১. আনসার তালিকা যোগ করুন"}
                  </span>
                </div>
                {!step1Done && canCreatePeople && (
                  <Link
                    href="/people?action=new"
                    className={buttonVariants({ variant: "outline", size: "xs" })}
                  >
                    {isEn ? "Add" : "যোগ করুন"}
                  </Link>
                )}
              </div>

              {/* Step 2 */}
              <div className="px-5 py-3 flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 min-w-0">
                  {step2Done ? (
                    <CheckCircle2
                      className="size-4 text-[var(--status-success-dot)] shrink-0"
                      aria-hidden="true"
                    />
                  ) : (
                    <AlertTriangle
                      className="size-4 text-[var(--status-warning-dot)] shrink-0"
                      aria-hidden="true"
                    />
                  )}
                  <span
                    className={`text-[13px] truncate ${
                      step2Done
                        ? "text-muted-foreground"
                        : "font-medium text-foreground"
                    }`}
                  >
                    {step2Done
                      ? isEn
                        ? "2. Deputy Chief & Assistant Assigned"
                        : "২. উপ-প্রধান ও সহকারী উপ-প্রধান নির্ধারিত"
                      : isEn
                      ? "2. Assign Deputy Head & Assistant"
                      : "২. উপ-প্রধান নির্ধারণ করুন"}
                  </span>
                </div>
                {!step2Done && (
                  <Link
                    href="/people"
                    className={buttonVariants({ variant: "outline", size: "xs" })}
                  >
                    {isEn ? "Assign" : "পদবি দিন"}
                  </Link>
                )}
              </div>

              {/* Step 3 */}
              <div className="px-5 py-3 flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 min-w-0">
                  {step3Done ? (
                    <CheckCircle2
                      className="size-4 text-[var(--status-success-dot)] shrink-0"
                      aria-hidden="true"
                    />
                  ) : (
                    <Circle
                      className="size-4 text-muted-foreground shrink-0"
                      aria-hidden="true"
                    />
                  )}
                  <span
                    className={`text-[13px] truncate ${
                      step3Done
                        ? "text-muted-foreground"
                        : "font-medium text-foreground"
                    }`}
                  >
                    {step3Done
                      ? isEn
                        ? `3. ${totalGroups} Groups Formed`
                        : `৩. ${enToBnDigits(totalGroups)}টি গ্রুপ তৈরি হয়েছে`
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
                    {isEn ? "Create" : "নতুন গ্রুপ"}
                  </Link>
                )}
              </div>

              {/* Step 4 */}
              <div className="px-5 py-3 space-y-2.5">
                <div className="flex items-center gap-2.5">
                  {step4Done ? (
                    <CheckCircle2
                      className="size-4 text-[var(--status-success-dot)] shrink-0"
                      aria-hidden="true"
                    />
                  ) : (
                    <AlertTriangle
                      className="size-4 text-[var(--status-warning-dot)] shrink-0"
                      aria-hidden="true"
                    />
                  )}
                  <span
                    className={`text-[13px] ${
                      step4Done
                        ? "text-muted-foreground"
                        : "font-medium text-foreground"
                    }`}
                  >
                    {step4Done
                      ? isEn
                        ? "4. All Clear — No Issues"
                        : "৪. কোনো সমস্যা নেই — সব প্রস্তুত"
                      : isEn
                      ? `4. Resolve Warnings (${groupedIssues.length} items)`
                      : `৪. সমস্যা সমাধান করুন (${enToBnDigits(groupedIssues.length)}টি বিষয়)`}
                  </span>
                </div>

                {!step4Done && (
                  <div className="pl-6 space-y-1.5">
                    {groupedIssues.map((issue) => (
                      <div
                        key={issue.code}
                        className="flex items-center justify-between gap-2 px-3 py-2 rounded-md border border-[var(--status-warning-border)] bg-[var(--status-warning-bg)] text-xs"
                      >
                        <div className="flex items-center gap-2 text-foreground min-w-0">
                          <span
                            className="size-1.5 rounded-full bg-[var(--status-warning-dot)] shrink-0"
                            aria-hidden="true"
                          />
                          <span className="font-medium truncate">
                            {isEn
                              ? getEnglishIssueSummary(issue.code, issue.count)
                              : issue.summaryBn}
                          </span>
                        </div>
                        <Link
                          href={issue.href}
                          className="font-semibold text-primary hover:underline inline-flex items-center gap-0.5 shrink-0"
                        >
                          <span>{isEn ? "Fix" : issue.actionTextBn}</span>
                          <ChevronRight className="size-3" aria-hidden="true" />
                        </Link>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Step 5 */}
              <div className="px-5 py-3 flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 min-w-0">
                  {step5Done ? (
                    <CheckCircle2
                      className="size-4 text-[var(--status-success-dot)] shrink-0"
                      aria-hidden="true"
                    />
                  ) : (
                    <Circle
                      className="size-4 text-muted-foreground shrink-0"
                      aria-hidden="true"
                    />
                  )}
                  <span className="text-[13px] font-medium text-foreground truncate">
                    {step5Done
                      ? isEn
                        ? "5. Report Ready for Export"
                        : "৫. রিপোর্ট ডাউনলোড করতে প্রস্তুত"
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
                      <ChevronRight className="size-3" aria-hidden="true" />
                    </Link>
                  }
                />
              </div>
            </CardContent>
          </Card>

          {/* Recent Generated Snapshots */}
          {recentRuns.length > 0 && (
            <Card>
              <CardHeader className="px-5 py-3.5 border-b border-border flex flex-row items-center justify-between">
                <CardTitle className="text-sm font-semibold flex items-center gap-2">
                  <History className="size-4 text-muted-foreground" />
                  <span>
                    {isEn ? "Recent Report Snapshots" : "সাম্প্রতিক সংরক্ষিত রিপোর্ট"}
                  </span>
                </CardTitle>
                <Link
                  href="/reports/history"
                  className="text-xs font-medium text-primary hover:underline"
                >
                  {isEn ? "History →" : "সব দেখুন →"}
                </Link>
              </CardHeader>
              <CardContent className="p-0 divide-y divide-border">
                {recentRuns.map((run) => (
                  <Link
                    key={run.id}
                    href={`/reports/history/${run.id}`}
                    className="flex items-center justify-between gap-3 px-5 py-2.5 hover:bg-muted/50 transition-colors text-xs"
                  >
                    <div className="min-w-0">
                      <div className="font-medium text-foreground truncate">
                        {run.eventName}
                      </div>
                      <div className="text-muted-foreground font-mono tabular-nums mt-0.5">
                        {new Date(run.createdAt).toLocaleString("bn-BD", {
                          month: "short",
                          day: "numeric",
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </div>
                    </div>
                    <Badge variant="secondary" className="font-mono tabular-nums">
                      {enToBnDigits(run.rowCount)} {isEn ? "rows" : "জন"}
                    </Badge>
                  </Link>
                ))}
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}
