import { Suspense } from "react";
import { redirect } from "next/navigation";

import { getCurrentActor } from "@/server/auth";
import { hasPermission } from "@/domain/authorization";
import {
  getCachedCombinedReportData,
  getCachedAllGroupsReportData,
  getCachedCurrentReportEvent,
  getCachedReportRuns,
} from "@/server/cache/queries";
import {
  CalendarIcon,
  AddIcon,
  GroupsIcon,
  FileDownloadIcon,
  CircleIcon,
  DatabaseIcon,
  ChevronDownIcon,
} from "@/lib/icons";
import { groupReadinessIssues } from "@/features/reports/lib/issue-fix-links";
import { computeBadgeAuditStats } from "@/domain/people/badge-audit-service";
import { DashboardView } from "@/features/dashboard/components/dashboard-view";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";

function DashboardSkeleton() {
  return (
    <div
      className="space-y-5 pb-10"
      aria-busy="true"
      aria-label="ড্যাশবোর্ড লোড হচ্ছে"
    >
      {/* 1. Calm Open Header */}
      <header className="flex flex-col gap-3.5 lg:flex-row lg:items-end lg:justify-between pt-0.5">
        <div className="space-y-1.5 min-w-0">
          <Skeleton className="h-7 w-72 rounded-md" />
          <div className="flex flex-wrap items-center gap-2 text-xs sm:text-[13px] text-muted-foreground">
            <span className="font-medium text-foreground">বিভাগ:</span>
            <Skeleton className="h-3.5 w-32 rounded-sm inline-block" />
            <span className="text-border" aria-hidden="true">
              ·
            </span>
            <span className="inline-flex items-center gap-1.5 font-mono tabular-nums">
              <CalendarIcon
                className="size-3.5 text-muted-foreground"
                aria-hidden="true"
              />
              <Skeleton className="h-3.5 w-20 rounded-sm inline-block" />
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <Button size="sm" className="h-9 px-3.5" disabled>
            <AddIcon className="size-4" aria-hidden="true" />
            <span>নতুন আনসার</span>
          </Button>
          <Button size="sm" variant="outline" className="h-9 px-3" disabled>
            <GroupsIcon
              className="size-3.5 text-muted-foreground"
              aria-hidden="true"
            />
            <span>নতুন গ্রুপ</span>
          </Button>
          <Button size="sm" variant="outline" className="h-9 px-3" disabled>
            <FileDownloadIcon
              className="size-3.5 text-muted-foreground"
              aria-hidden="true"
            />
            <span>রিপোর্ট সেন্টার</span>
          </Button>
          <Button size="sm" variant="outline" className="h-9 px-3" disabled>
            <DatabaseIcon
              className="size-3.5 text-muted-foreground"
              aria-hidden="true"
            />
            <span>ব্যাকআপ</span>
            <ChevronDownIcon className="size-3 text-muted-foreground" aria-hidden="true" />
          </Button>
          <Button size="sm" variant="outline" className="h-9 px-3" disabled>
            <FileDownloadIcon
              className="size-3.5 text-muted-foreground"
              aria-hidden="true"
            />
            <span>ডাউনলোড</span>
            <ChevronDownIcon className="size-3 text-muted-foreground" aria-hidden="true" />
          </Button>
        </div>
      </header>

      {/* 2. Breathable 5-Metric Summary Card */}
      <section className="rounded-lg border border-border bg-card overflow-hidden">
        <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-5 divide-y sm:divide-y-0">
          {[
            { label: "সক্রিয় আনসার", unit: "জন" },
            { label: "গঠিত গ্রুপ", unit: "টি" },
            { label: "শীর্ষ নেতৃত্ব কাঠামো", unit: "জন" },
            { label: "মিসিং ব্যাজ", unit: "টি" },
            { label: "অমীমাংসিত বিষয়", unit: "টি" },
          ].map((item, idx) => (
            <div
              key={item.label}
              className={`px-4 py-4 sm:px-5 ${
                idx < 4 ? "sm:border-r border-border/70" : ""
              } min-w-0`}
            >
              <div className="text-xs font-medium text-muted-foreground">
                {item.label}
              </div>
              <div className="mt-1.5 flex items-baseline gap-1.5">
                <Skeleton className="h-6 w-12 rounded-sm" />
                <span className="text-xs text-muted-foreground">{item.unit}</span>
              </div>
              <Skeleton className="mt-2.5 h-3 w-28 rounded-sm" />
            </div>
          ))}
        </div>
      </section>

      {/* 3. Two-Column Layout Skeleton */}
      <div className="grid grid-cols-1 xl:grid-cols-[minmax(0,1fr)_340px] gap-5 items-start">
        <section className="rounded-lg border border-border bg-card overflow-hidden">
          <div className="px-4 py-3.5 border-b border-border flex items-center justify-between gap-2">
            <span className="text-sm font-semibold text-foreground">
              গ্রুপ রস্টার ও তদারকি
            </span>
            <Skeleton className="h-8 w-48 rounded-md" />
          </div>
          <div className="divide-y divide-border/60">
            {Array.from({ length: 6 }).map((_, i) => (
              <div
                key={i}
                className="px-4 py-3 flex items-center justify-between gap-4"
              >
                <div className="flex items-center gap-3 min-w-0 flex-1">
                  <Skeleton className="h-4 w-6 rounded-sm" />
                  <Skeleton className="h-4 w-44 rounded-sm" />
                </div>
                <Skeleton className="h-5 w-14 rounded-sm" />
                <Skeleton className="h-4 w-16 rounded-sm" />
                <Skeleton className="h-4 w-20 rounded-sm" />
              </div>
            ))}
          </div>
        </section>

        <aside className="space-y-5 min-w-0">
          <section className="rounded-lg border border-border bg-card overflow-hidden">
            <div className="px-4 py-3.5 border-b border-border space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="font-semibold text-foreground text-sm">
                  রিপোর্ট প্রস্তুতি অগ্রগতি
                </span>
                <Skeleton className="h-4 w-16 rounded-sm" />
              </div>
              <Skeleton className="h-2 w-full rounded-full" />
            </div>
            <div className="divide-y divide-border/60">
              {[
                "১. তালিকা যোগ করুন",
                "২. উপ-প্রধান নির্ধারণ",
                "৩. গ্রুপ তৈরি করুন",
                "৪. ত্রুটি সমাধান",
                "৫. রিপোর্ট ডাউনলোড",
              ].map((step) => (
                <div
                  key={step}
                  className="px-4 py-2.5 flex items-center gap-2.5 text-xs sm:text-[13px] text-muted-foreground"
                >
                  <CircleIcon className="size-4 shrink-0" aria-hidden="true" />
                  <span>{step}</span>
                </div>
              ))}
            </div>
          </section>

          <section className="rounded-lg border border-border bg-card overflow-hidden">
            <div className="px-4 py-3 border-b border-border flex items-center justify-between">
              <span className="text-sm font-semibold text-foreground">
                ব্যাজ স্তর বিভাজন
              </span>
              <Skeleton className="h-4 w-10 rounded-sm" />
            </div>
            <div className="p-4 space-y-2.5">
              <Skeleton className="h-2 w-full rounded-full" />
              <Skeleton className="h-4 w-full rounded-sm" />
              <Skeleton className="h-4 w-full rounded-sm" />
              <Skeleton className="h-4 w-full rounded-sm" />
              <Skeleton className="h-4 w-full rounded-sm" />
            </div>
          </section>
        </aside>
      </div>
    </div>
  );
}

async function DashboardLoader() {
  const actor = await getCurrentActor();
  if (!actor) {
    redirect("/login");
  }

  // Fetch report data, group readiness & recent exports in parallel (cached per session, invalidated on mutations)
  const [combinedPayload, allGroupsPayload, reportEvent, recentRunsRes] = await Promise.all([
    getCachedCombinedReportData(actor, { includeRows: false }),
    getCachedAllGroupsReportData(actor),
    getCachedCurrentReportEvent(actor),
    getCachedReportRuns({ page: 1, pageSize: 4 }, actor),
  ]);

  const badgeAudit = computeBadgeAuditStats(
    combinedPayload.personnelBadges || [],
    reportEvent.departmentBadgePrefix || "১৬/"
  );

  const { readiness } = combinedPayload;
  const { totalGroups, groups } = allGroupsPayload;

  // Group issues with fix links
  const groupIssuesList = groups.map((g) => ({
    groupId: g.groupId,
    groupName: g.groupName,
    issues: g.issues,
  }));
  const groupedIssues = groupReadinessIssues(readiness.issues, groupIssuesList);

  // Evaluate step completion rules from §5.2
  // 1. active people > 0
  const step1Done = readiness.totalActivePersonnel > 0;

  // 2. deputyHead >= 1 and no MISSING_DEPUTY_HEAD
  const step2Done =
    readiness.tierCounts.deputyHead >= 1 &&
    !readiness.issues.some((i) => i.code === "MISSING_DEPUTY_HEAD");

  // 3. active groups > 0
  const step3Done = totalGroups > 0;

  // 4. no warning or error issues
  const step4Done = groupedIssues.length === 0;

  // 5. report ready to export (when 1-4 pass)
  const step5Done = step1Done && step2Done && step3Done && step4Done;

  const stepsCompletedCount = [
    step1Done,
    step2Done,
    step3Done,
    step4Done,
    step5Done,
  ].filter(Boolean).length;
  const progressPercent = Math.round((stepsCompletedCount / 5) * 100);

  // Permission flags
  const canCreatePeople = hasPermission(actor.role, "people:create");
  const canCreateGroup = hasPermission(actor.role, "groups:create");
  const canAssignGroup = hasPermission(actor.role, "groups:assign");
  const canUpdatePeople = hasPermission(actor.role, "people:update");
  const canImport = hasPermission(actor.role, "imports:manage");
  const canExportReport = hasPermission(actor.role, "reports:export");
  const canManageSettings = hasPermission(actor.role, "settings:manage");

  return (
    <DashboardView
      reportEvent={reportEvent}
      totalActivePersonnel={readiness.totalActivePersonnel}
      deputyHeadCount={readiness.tierCounts.deputyHead}
      assistantDeputyHeadCount={readiness.tierCounts.assistantDeputyHead}
      groupLeaderCount={readiness.tierCounts.groupLeader}
      groupMemberCount={readiness.tierCounts.groupMember}
      unassignedCount={readiness.totalUnassignedPersonnel}
      totalGroups={totalGroups}
      totalMembers={allGroupsPayload.totalMembers}
      groupedIssues={groupedIssues}
      step1Done={step1Done}
      step2Done={step2Done}
      step3Done={step3Done}
      step4Done={step4Done}
      step5Done={step5Done}
      stepsCompletedCount={stepsCompletedCount}
      progressPercent={progressPercent}
      permissions={{
        canCreatePeople,
        canCreateGroup,
        canAssignGroup,
        canUpdatePeople,
        canImport,
        canExportReport,
        canManageSettings,
      }}
      missingBadgesCount={badgeAudit.missingCount}
      groupsSummary={groups.map((g) => ({
        groupId: g.groupId,
        leaderName: g.leader?.name || g.groupName,
        leaderBadge: g.leader?.badgeNo || null,
        totalMembers: g.totalMembers,
        issueCount: g.issues.length,
      }))}
      recentRuns={recentRunsRes.runs.map((r) => ({
        id: r.id,
        reportType: r.reportType,
        eventName: r.eventName,
        rowCount: r.rowCount,
        createdAt: r.createdAt,
      }))}
    />
  );
}

export default function DashboardPage() {
  return (
    <Suspense fallback={<DashboardSkeleton />}>
      <DashboardLoader />
    </Suspense>
  );
}
