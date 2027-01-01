import { Suspense } from "react";
import { redirect } from "next/navigation";
import { getCurrentActor } from "@/server/auth";
import { hasPermission } from "@/domain/authorization";
import { getCachedReportRuns } from "@/server/cache/queries";
import { ReportHistoryTable } from "@/features/reports/components/report-history-table";
import { Alert, AlertTitle, AlertDescription } from "@/components/ui/alert";

import type { ReportType } from "@/server/db/schema";
import { getServerTranslation } from "@/lib/i18n/server";
import { Skeleton } from "@/components/ui/skeleton";
import { Card, CardContent } from "@/components/ui/card";
import { ShieldAlertIcon, HistoryIcon } from "@/lib/icons";

export const metadata = {
  title: "রিপোর্ট ইতিহাস | CPDS",
  description: "পূর্বে উৎপাদিত সকল রিপোর্টের তালিকা ও স্ন্যাপশট",
};

interface HistoryPageProps {
  searchParams: Promise<{
    reportType?: string;
    search?: string;
    page?: string;
  }>;
}

function ReportHistorySkeleton() {
  return (
    <div className="space-y-6" aria-busy="true" aria-label="রিপোর্ট ইতিহাস লোড হচ্ছে">
      <div>
        <div className="flex items-center gap-2">
          <HistoryIcon className="size-5 text-primary" />
          <h2 className="text-xl sm:text-2xl font-semibold text-foreground">
            রিপোর্ট ইতিহাস
          </h2>
        </div>
        <p className="text-xs sm:text-sm text-muted-foreground mt-1 leading-relaxed">
          পূর্বে উৎপাদিত ও সংরক্ষিত সকল অফিসিয়াল রিপোর্টের তালিকা
        </p>
      </div>

      {/* Filter toolbar skeleton matching ReportHistoryTable */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
        <Skeleton className="h-9 w-full sm:max-w-xs rounded-md" />
        <Skeleton className="h-9 w-44 rounded-md" />
      </div>

      <Card className="bg-card border-border shadow-none overflow-hidden">
        <CardContent className="p-0 overflow-hidden">
          <div className="h-10 border-b border-border bg-muted/40 flex items-center px-4 gap-4">
            <Skeleton className="h-3.5 w-28 rounded-sm" />
            <Skeleton className="h-3.5 w-40 rounded-sm" />
            <Skeleton className="h-3.5 w-20 rounded-sm" />
            <Skeleton className="h-3.5 w-24 rounded-sm" />
            <Skeleton className="h-3.5 w-16 ml-auto rounded-sm" />
          </div>
          <div className="divide-y divide-border">
            {[1, 2, 3, 4, 5, 6].map((i) => (
              <div key={i} className="h-14 flex items-center px-4 gap-4">
                <Skeleton className="h-5 w-24 rounded-md" />
                <Skeleton className="h-4 w-44 rounded-sm" />
                <Skeleton className="h-4 w-16 rounded-sm" />
                <Skeleton className="h-4 w-28 rounded-sm" />
                <Skeleton className="h-7 w-16 ml-auto rounded-md" />
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

async function ReportHistoryLoader({ searchParams }: HistoryPageProps) {
  const [actor, { t }, resolvedParams] = await Promise.all([
    getCurrentActor(),
    getServerTranslation(),
    searchParams,
  ]);

  if (!actor) {
    redirect("/login");
  }

  if (!hasPermission(actor.role, "reports:view")) {
    return (
      <Alert variant="destructive" className="p-6">
        <ShieldAlertIcon className="size-5 shrink-0" />
        <AlertTitle className="text-sm font-semibold">
          {t.reports.historyNoPermissionTitle}
        </AlertTitle>
        <AlertDescription className="text-xs mt-1">
          {t.reports.historyNoPermissionDesc}
        </AlertDescription>
      </Alert>
    );
  }

  const page = parseInt(resolvedParams.page || "1", 10) || 1;

  const { runs, total } = await getCachedReportRuns(
    {
      reportType: (resolvedParams.reportType as ReportType) || undefined,
      search: resolvedParams.search || undefined,
      page,
      pageSize: 25,
    },
    actor
  );

  return (
    <div className="space-y-6">
      <div>
        <div className="flex items-center gap-2">
          <HistoryIcon className="size-5 text-primary" />
          <h2 className="text-xl sm:text-2xl font-semibold text-foreground">
            {t.reports.historyHeading}
          </h2>
        </div>
        <p className="text-xs sm:text-sm text-muted-foreground mt-1 leading-relaxed">
          {t.reports.historyHeadingDesc}
        </p>
      </div>

      <ReportHistoryTable
        runs={runs}
        total={total}
        currentPage={page}
      />
    </div>
  );
}

export default function ReportHistoryPage(props: HistoryPageProps) {
  return (
    <Suspense fallback={<ReportHistorySkeleton />}>
      <ReportHistoryLoader {...props} />
    </Suspense>
  );
}
