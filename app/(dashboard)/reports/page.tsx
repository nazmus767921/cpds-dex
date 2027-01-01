import { Suspense } from "react";
import { redirect } from "next/navigation";

import { getCurrentActor } from "@/server/auth";
import { hasPermission } from "@/domain/authorization";
import {
  getCachedCurrentReportEvent,
  getCachedCombinedReportData,
  getCachedAllGroupsReportData,
  getCachedReportRuns,
} from "@/server/cache/queries";
import {
  ShieldAlertIcon,
  BuildingIcon,
  CalendarIcon,
  EditIcon,
  EyeIcon,
  FilePdfIcon,
  SpreadsheetIcon,
  ArchiveIcon,
} from "@/lib/icons";
import { groupReadinessIssues } from "@/features/reports/lib/issue-fix-links";
import { ReportCentreView } from "@/features/reports/components/report-centre-view";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

export const metadata = {
  title: "রিপোর্ট | CPDS DEX",
  description: "অফিসিয়াল রিপোর্ট তৈরি ও ডাউনলোড করুন",
};

function ReportCentreSkeleton() {
  return (
    <div className="space-y-3 pb-6" aria-busy="true" aria-label="রিপোর্ট সেন্টার লোড হচ্ছে">
      {/* Unified Fused Report Command Sheet matching ReportCentreView */}
      <div className="command-sheet">
        {/* Strip 1: Event Identity, Readiness Pill & Edit Action */}
        <div className="command-sheet-header">
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 min-w-0">
            <h1 className="text-base sm:text-[17px] font-semibold text-foreground leading-snug">
              রিপোর্ট
            </h1>
            <span className="text-border" aria-hidden="true">·</span>
            <Skeleton className="h-4 w-36 rounded-sm" />
            <span className="hidden md:inline text-border" aria-hidden="true">·</span>
            <span className="hidden md:inline-flex items-center gap-1 text-xs text-muted-foreground">
              <BuildingIcon className="size-3 text-muted-foreground/70" />
              <Skeleton className="h-3.5 w-24 rounded-sm" />
            </span>
            <span className="hidden sm:inline text-border" aria-hidden="true">·</span>
            <span className="hidden sm:inline-flex items-center gap-1 text-xs font-mono tabular-nums text-muted-foreground">
              <CalendarIcon className="size-3 text-muted-foreground/70" />
              <Skeleton className="h-3.5 w-20 rounded-sm" />
            </span>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <Skeleton className="h-8 w-20 rounded-[4px]" />
            <Button variant="outline" size="sm" disabled className="gap-1.5">
              <EditIcon className="size-3.5 text-muted-foreground" />
              <span>সম্পাদনা</span>
            </Button>
          </div>
        </div>

        {/* Strip 2: Fused 2×2 Hairline Export Matrix */}
        <div className="grid grid-cols-1 md:grid-cols-2">
          {/* Quadrant 1: সম্মিলিত তালিকা */}
          <div className="p-4 border-b border-border md:border-r flex flex-col justify-between gap-3">
            <div className="space-y-1">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-sm font-semibold text-foreground">সম্মিলিত তালিকা</h2>
                <Badge variant="secondary" className="font-mono tabular-nums">
                  <Skeleton className="h-3.5 w-8 inline-block align-middle mr-1" />জন
                </Badge>
              </div>
              <p className="text-xs text-muted-foreground leading-relaxed">
                ৪ স্তরের পদমর্যাদা অনুসারে সকল দায়িত্বশীল ও আনসারের পূর্ণাঙ্গ তালিকা
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              <Button variant="secondary" size="sm" disabled className="border border-border gap-1.5">
                <EyeIcon className="size-3.5 text-muted-foreground" />
                <span>প্রিভিউ দেখুন</span>
              </Button>
              <div className="flex items-center gap-1.5 ml-auto">
                <Button variant="outline" size="sm" disabled>
                  <FilePdfIcon className="size-3.5 text-[var(--status-danger)]" />
                  <span>PDF</span>
                </Button>
                <Button size="sm" disabled>
                  <SpreadsheetIcon className="size-3.5" />
                  <span>Excel</span>
                </Button>
              </div>
            </div>
          </div>

          {/* Quadrant 2: শীর্ষ নেতৃত্ব ও গ্রুপ লিডার */}
          <div className="p-4 border-b border-border flex flex-col justify-between gap-3">
            <div className="space-y-1">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-sm font-semibold text-foreground">শীর্ষ নেতৃত্ব ও গ্রুপ লিডার</h2>
                <Badge variant="secondary" className="font-mono tabular-nums">
                  <Skeleton className="h-3.5 w-6 inline-block align-middle mr-1" />জন
                </Badge>
              </div>
              <p className="text-xs text-muted-foreground leading-relaxed">
                উপ-প্রধান, সহকারী উপ-প্রধান ও গ্রুপ লিডারদের সমন্বয়ে অফিসিয়াল নেতৃত্ব তালিকা
              </p>
            </div>
            <div className="flex items-center justify-end gap-1.5">
              <Button variant="outline" size="sm" disabled>
                <FilePdfIcon className="size-3.5 text-[var(--status-danger)]" />
                <span>PDF</span>
              </Button>
              <Button variant="outline" size="sm" disabled>
                <SpreadsheetIcon className="size-3.5 text-[var(--status-success)]" />
                <span>Excel</span>
              </Button>
            </div>
          </div>

          {/* Quadrant 3: সকল গ্রুপ */}
          <div className="p-4 border-b md:border-b-0 md:border-r border-border flex flex-col justify-between gap-3">
            <div className="space-y-1">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-sm font-semibold text-foreground">সকল গ্রুপ</h2>
                <Badge variant="secondary" className="font-mono tabular-nums">
                  <Skeleton className="h-3.5 w-6 inline-block align-middle mr-1" />টি গ্রুপ
                </Badge>
              </div>
              <p className="text-xs text-muted-foreground leading-relaxed">
                প্রত্যেকটি গ্রুপের আনসার তালিকা একক নথিতে বা জিপ ফাইলে ডাউনলোড করুন
              </p>
            </div>
            <div className="flex items-center justify-end gap-1.5">
              <Button variant="outline" size="sm" disabled>
                <FilePdfIcon className="size-3.5 text-[var(--status-danger)]" />
                <span>PDF</span>
              </Button>
              <Button variant="outline" size="sm" disabled>
                <SpreadsheetIcon className="size-3.5 text-[var(--status-success)]" />
                <span>Excel</span>
              </Button>
              <Button variant="outline" size="sm" disabled>
                <ArchiveIcon className="size-3.5 text-muted-foreground" />
                <span>ZIP</span>
              </Button>
            </div>
          </div>

          {/* Quadrant 4: একটি গ্রুপ */}
          <div className="p-4 flex flex-col justify-between gap-3">
            <div className="space-y-1">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-sm font-semibold text-foreground">একটি গ্রুপ</h2>
                <Badge variant="outline" className="text-xs font-normal">একক নির্বাচন</Badge>
              </div>
              <p className="text-xs text-muted-foreground leading-relaxed">
                নির্দিষ্ট গ্রুপের আনসার তালিকা সরাসরি ডাউনলোড করুন
              </p>
            </div>
            <div className="flex items-center gap-1.5">
              <Skeleton className="h-8 flex-1 rounded-md" />
              <Button variant="outline" size="sm" disabled>PDF</Button>
              <Button variant="outline" size="sm" disabled>Excel</Button>
            </div>
          </div>
        </div>
      </div>

      {/* Second Command Sheet: Recent History & Group Table */}
      <div className="command-sheet">
        <div className="command-sheet-toolbar flex items-center justify-between gap-2">
          <Skeleton className="h-4 w-40 rounded-sm" />
          <Skeleton className="h-7 w-24 rounded-md" />
        </div>
        <div className="divide-y divide-border/60">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="px-4 py-3 flex items-center justify-between gap-4">
              <Skeleton className="h-4 w-44 rounded-sm" />
              <Skeleton className="h-4 w-24 rounded-sm" />
              <Skeleton className="h-7 w-20 rounded-md" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

async function ReportsLoader() {
  const actor = await getCurrentActor();
  if (!actor) {
    redirect("/login");
  }

  if (!hasPermission(actor.role, "reports:view")) {
    return (
      <Alert variant="destructive" className="p-6">
        <ShieldAlertIcon className="size-5 shrink-0" />
        <AlertTitle className="text-sm font-semibold">
          অনুমতি নেই
        </AlertTitle>
        <AlertDescription className="text-xs mt-1">
          রিপোর্ট দেখার অনুমতি আপনার একাউন্টে নেই।
        </AlertDescription>
      </Alert>
    );
  }

  const canConfigure = hasPermission(actor.role, "reports:configure");

  const [currentEvent, combinedPayload, allGroupsPayload, recentRunsResult] =
    await Promise.all([
      getCachedCurrentReportEvent(actor),
      getCachedCombinedReportData(actor, { includeRows: false }),
      getCachedAllGroupsReportData(actor),
      getCachedReportRuns({ page: 1, pageSize: 5 }, actor),
    ]);

  const groupIssuesList = allGroupsPayload.groups.map((g) => ({
    groupId: g.groupId,
    groupName: g.groupName,
    issues: g.issues,
  }));

  const groupedIssues = groupReadinessIssues(
    combinedPayload.readiness.issues,
    groupIssuesList
  );

  return (
    <ReportCentreView
      initialEvent={currentEvent}
      canConfigure={canConfigure}
      combinedPayload={combinedPayload}
      allGroups={allGroupsPayload.groups}
      groupedIssues={groupedIssues}
      recentRuns={recentRunsResult.runs}
      personnelBadges={combinedPayload.personnelBadges || []}
    />
  );
}

export default function ReportsPage() {
  return (
    <Suspense fallback={<ReportCentreSkeleton />}>
      <ReportsLoader />
    </Suspense>
  );
}
