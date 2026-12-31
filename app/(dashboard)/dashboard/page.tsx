import { Suspense } from "react";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { Calendar, Plus, UsersRound, FileDown, Circle } from "lucide-react";
import { getCurrentActor } from "@/server/auth";
import { hasPermission } from "@/domain/authorization";
import { getCombinedReportData } from "@/features/reports/services/combined-report-service";
import { getAllGroupsReportData } from "@/features/reports/services/group-report-service";
import { getCurrentReportEvent } from "@/features/reports/services/report-event-service";
import { listReportRuns } from "@/features/reports/services/snapshot-service";
import { groupReadinessIssues } from "@/features/reports/lib/issue-fix-links";
import { computeBadgeAuditStats } from "@/domain/people/badge-audit-service";
import { DashboardView } from "@/features/dashboard/components/dashboard-view";
import { Skeleton } from "@/components/ui/skeleton";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

function DashboardSkeleton() {
  return (
    <div className="space-y-6 pb-8" aria-busy="true" aria-label="ড্যাশবোর্ড লোড হচ্ছে">
      {/* Event Header & Command Card */}
      <Card className="bg-card border-border shadow-none">
        <CardContent className="p-5 sm:p-6 space-y-5">
          {/* Top Row: Event Identification + Quick Actions */}
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 border-b border-border/60 pb-5">
            <div className="space-y-1">
              <Skeleton className="h-7 w-64 rounded-sm" />
              <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                <span className="font-medium text-foreground">বিভাগ:</span>
                <Skeleton className="h-3.5 w-24 rounded-sm inline-block" />
                <span className="text-muted-foreground/60">•</span>
                <span className="inline-flex items-center gap-1 font-mono tabular-nums">
                  <Calendar className="size-3.5 text-muted-foreground" aria-hidden="true" />
                  <Skeleton className="h-3.5 w-20 rounded-sm inline-block" />
                </span>
              </div>
            </div>

            {/* Quick Action Toolbar Shell */}
            <div className="flex flex-wrap items-center gap-2">
              <Button size="sm" disabled>
                <Plus className="size-3.5 mr-1" aria-hidden="true" />
                <span>নতুন আনসার</span>
              </Button>
              <Button size="sm" variant="outline" disabled>
                <UsersRound className="size-3.5 mr-1 text-primary" aria-hidden="true" />
                <span>নতুন গ্রুপ</span>
              </Button>
              <Button size="sm" variant="outline" disabled>
                <FileDown className="size-3.5 mr-1 text-primary" aria-hidden="true" />
                <span>রিপোর্ট সেন্টার</span>
              </Button>
            </div>
          </div>

          {/* High-Density Typography-First Metrics Ledger */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4 pt-1">
            <div className="space-y-1">
              <div className="text-xs font-medium text-muted-foreground">
                সক্রিয় আনসার
              </div>
              <div className="text-xl sm:text-2xl font-bold font-mono tabular-nums text-foreground flex items-baseline gap-1">
                <Skeleton className="h-7 w-12 rounded-sm" />
                <span className="text-xs font-normal text-muted-foreground font-sans">
                  জন
                </span>
              </div>
            </div>

            <div className="space-y-1">
              <div className="text-xs font-medium text-muted-foreground">
                গঠিত গ্রুপ
              </div>
              <div className="text-xl sm:text-2xl font-bold font-mono tabular-nums text-foreground flex items-baseline gap-1">
                <Skeleton className="h-7 w-10 rounded-sm" />
                <span className="text-xs font-normal text-muted-foreground font-sans">
                  টি
                </span>
              </div>
            </div>

            <div className="space-y-1">
              <div className="text-xs font-medium text-muted-foreground">
                শীর্ষ নেতৃত্ব কাঠামো
              </div>
              <div className="text-sm sm:text-base font-semibold text-foreground flex items-center gap-1.5 mt-0.5">
                <Skeleton className="h-5 w-28 rounded-sm" />
              </div>
            </div>

            <div className="space-y-1">
              <div className="text-xs font-medium text-muted-foreground flex items-center justify-between">
                <span>মিসিং ব্যাজ</span>
                <span className="text-muted-foreground text-xs font-sans font-medium">অডিট →</span>
              </div>
              <div className="text-xl sm:text-2xl font-bold font-mono tabular-nums text-foreground flex items-baseline gap-1">
                <Skeleton className="h-7 w-10 rounded-sm" />
                <span className="text-xs font-normal text-muted-foreground font-sans">
                  টি
                </span>
              </div>
            </div>

            <div className="space-y-1">
              <div className="text-xs font-medium text-muted-foreground">
                অমীমাংসিত বিষয়
              </div>
              <div className="text-xl sm:text-2xl font-bold font-mono tabular-nums text-foreground flex items-baseline gap-1">
                <Skeleton className="h-7 w-10 rounded-sm" />
                <span className="text-xs font-normal text-muted-foreground font-sans">
                  টি
                </span>
              </div>
            </div>
          </div>

          {/* Progress Overview Bar */}
          <div className="space-y-2 pt-2 border-t border-border/50">
            <div className="flex items-center justify-between text-xs sm:text-sm font-medium">
              <span className="text-foreground font-semibold">
                রিপোর্ট প্রস্তুতি অগ্রগতি
              </span>
              <span className="text-muted-foreground flex items-center gap-1.5">
                <Skeleton className="h-4 w-10 rounded-sm inline-block" />
                <span>সম্পন্ন</span>
                <span>(</span>
                <Skeleton className="h-4 w-10 rounded-sm inline-block" />
                <span>)</span>
              </span>
            </div>
            <Skeleton className="h-2 w-full rounded-full" />
          </div>
        </CardContent>
      </Card>

      {/* 5-Step Actionable Checklist Card */}
      <Card className="border-border shadow-none">
        <CardHeader className="p-5 pb-3 border-b border-border/60">
          <CardTitle className="text-base font-bold flex items-center justify-between text-balance">
            <span>রিপোর্ট প্রস্তুতি চেকলিস্ট</span>
            <Skeleton className="h-5 w-24 rounded-md" />
          </CardTitle>
        </CardHeader>
        <CardContent className="p-0 divide-y divide-border/60">
          <div className="p-4 sm:p-5 flex items-start justify-between gap-3">
            <div className="flex items-start gap-3">
              <Circle className="size-5 text-muted-foreground shrink-0 mt-0.5" aria-hidden="true" />
              <div className="space-y-0.5">
                <div className="font-semibold text-sm sm:text-base text-foreground text-balance">
                  ১. আনসার তালিকা যোগ করুন
                </div>
                <p className="text-xs text-muted-foreground text-pretty leading-relaxed">
                  সক্রিয় আনসারদের তথ্য সিস্টেমে সংরক্ষিত আছে।
                </p>
              </div>
            </div>
          </div>

          <div className="p-4 sm:p-5 flex items-start justify-between gap-3">
            <div className="flex items-start gap-3">
              <Circle className="size-5 text-muted-foreground shrink-0 mt-0.5" aria-hidden="true" />
              <div className="space-y-0.5">
                <div className="font-semibold text-sm sm:text-base text-foreground text-balance">
                  ২. উপ-প্রধান বা সহকারী উপ-প্রধান নির্ধারণ করুন
                </div>
                <p className="text-xs text-muted-foreground text-pretty leading-relaxed">
                  সম্মিলিত প্রতিবেদনের শীর্ষ কাঠামোর জন্য উপ-প্রধান পদবি নির্ধারণ আবশ্যক।
                </p>
              </div>
            </div>
          </div>

          <div className="p-4 sm:p-5 flex items-start justify-between gap-3">
            <div className="flex items-start gap-3">
              <Circle className="size-5 text-muted-foreground shrink-0 mt-0.5" aria-hidden="true" />
              <div className="space-y-0.5">
                <div className="font-semibold text-sm sm:text-base text-foreground text-balance">
                  ৩. গ্রুপ তৈরি করুন
                </div>
                <p className="text-xs text-muted-foreground text-pretty leading-relaxed">
                  আনসারদের অন্তর্ভুক্ত করতে নতুন গ্রুপ ও গ্রুপ লিডার নির্ধারণ করুন।
                </p>
              </div>
            </div>
          </div>

          <div className="p-4 sm:p-5 flex items-start justify-between gap-3">
            <div className="flex items-start gap-3">
              <Circle className="size-5 text-muted-foreground shrink-0 mt-0.5" aria-hidden="true" />
              <div className="space-y-0.5">
                <div className="font-semibold text-sm sm:text-base text-foreground text-balance">
                  ৪. সমস্যা সমাধান করুন
                </div>
                <p className="text-xs text-muted-foreground text-pretty leading-relaxed">
                  নিচের সমস্যাগুলো ঠিক করলে প্রতিবেদন পুরোপুরি নির্ভুলভাবে প্রস্তুত হবে।
                </p>
              </div>
            </div>
          </div>

          <div className="p-4 sm:p-5 flex items-start justify-between gap-3">
            <div className="flex items-start gap-3">
              <Circle className="size-5 text-muted-foreground shrink-0 mt-0.5" aria-hidden="true" />
              <div className="space-y-0.5">
                <div className="font-semibold text-sm sm:text-base text-foreground text-balance">
                  ৫. চূড়ান্ত রিপোর্ট রফতানি
                </div>
                <p className="text-xs text-muted-foreground text-pretty leading-relaxed">
                  সকল তথ্য যাচাই শেষে পিডিএফ ও এক্সেল ফরম্যাটে ডাউনলোড করুন।
                </p>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

async function DashboardLoader() {
  await connection();
  const actor = await getCurrentActor();
  if (!actor) {
    redirect("/login");
  }

  // Fetch report data, group readiness & recent exports in parallel (skip row compilation for dashboard metrics)
  const [combinedPayload, allGroupsPayload, reportEvent, recentRunsRes] = await Promise.all([
    getCombinedReportData(actor, { includeRows: false }),
    getAllGroupsReportData(actor),
    getCurrentReportEvent(actor),
    listReportRuns({ page: 1, pageSize: 4 }, actor),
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
  const canImport = hasPermission(actor.role, "imports:manage");
  const canExportReport = hasPermission(actor.role, "reports:export");
  const canManageSettings = hasPermission(actor.role, "settings:manage");

  return (
    <DashboardView
      reportEvent={reportEvent}
      totalActivePersonnel={readiness.totalActivePersonnel}
      deputyHeadCount={readiness.tierCounts.deputyHead}
      assistantDeputyHeadCount={readiness.tierCounts.assistantDeputyHead}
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
