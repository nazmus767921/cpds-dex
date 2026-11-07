import { Suspense } from "react";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { getCurrentActor } from "@/server/auth";
import { hasPermission } from "@/domain/authorization";
import { listReportRuns } from "@/features/reports/services/snapshot-service";
import { ReportHistoryTable } from "@/features/reports/components/report-history-table";
import { Alert, AlertTitle, AlertDescription } from "@/components/ui/alert";
import { ShieldAlert, History } from "lucide-react";
import type { ReportType } from "@/server/db/schema";
import { getServerTranslation } from "@/lib/i18n/server";
import { Skeleton } from "@/components/ui/skeleton";
import { Card, CardContent } from "@/components/ui/card";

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
      <div className="flex items-center gap-3">
        <Skeleton className="size-10 rounded-lg" />
        <div className="space-y-1.5">
          <Skeleton className="h-7 w-48" />
          <Skeleton className="h-4 w-64" />
        </div>
      </div>
      <Card className="bg-card border-border shadow-none">
        <CardContent className="p-0 overflow-hidden">
          <div className="h-10 border-b border-border bg-muted/40 flex items-center px-4 gap-4">
            <Skeleton className="h-4 w-28" />
            <Skeleton className="h-4 w-36" />
            <Skeleton className="h-4 w-20" />
          </div>
          <div className="divide-y divide-border">
            {[1, 2, 3, 4, 5].map((i) => (
              <div key={i} className="h-14 flex items-center px-4 gap-4">
                <Skeleton className="h-4 w-32" />
                <Skeleton className="h-4 w-40" />
                <Skeleton className="h-4 w-24" />
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

async function ReportHistoryLoader({ searchParams }: HistoryPageProps) {
  await connection();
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
        <ShieldAlert className="size-5 shrink-0" />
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

  const { runs, total } = await listReportRuns(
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
          <History className="size-5 text-primary" />
          <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-foreground">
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
