import { redirect } from "next/navigation";
import { getCurrentActor } from "@/server/auth";
import { hasPermission } from "@/domain/authorization";
import { listReportRuns } from "@/features/reports/services/snapshot-service";
import { ReportHistoryTable } from "@/features/reports/components/report-history-table";
import { Alert, AlertTitle, AlertDescription } from "@/components/ui/alert";
import { ShieldAlert, History } from "lucide-react";
import type { ReportType } from "@/server/db/schema";

export const dynamic = "force-dynamic";

interface HistoryPageProps {
  searchParams: Promise<{
    reportType?: string;
    search?: string;
    page?: string;
  }>;
}

export default async function ReportHistoryPage(props: HistoryPageProps) {
  const actor = await getCurrentActor();
  if (!actor) {
    redirect("/login");
  }

  if (!hasPermission(actor.role, "reports:view")) {
    return (
      <Alert variant="destructive" className="p-6">
        <ShieldAlert className="size-5 shrink-0" />
        <AlertTitle className="text-sm font-semibold">
          অনুমতি নেই (Access Denied — 403)
        </AlertTitle>
        <AlertDescription className="text-xs mt-1">
          প্রতিবেদন ইতিহাস দেখার অনুমতি নেই।
        </AlertDescription>
      </Alert>
    );
  }

  const resolvedParams = await props.searchParams;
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
            প্রতিবেদন ইতিহাস ও সংরক্ষিত সংস্করণ (Report History)
          </h2>
        </div>
        <p className="text-xs sm:text-sm text-muted-foreground mt-1 leading-relaxed">
          পূর্বে প্রস্তুতকৃত ও ডাউনলোডকৃত সকল প্রতিবেদনের অপরিবর্তনীয় স্ন্যাপশট। মূল রেকর্ড পরবর্তীতে পরিবর্তিত হলেও পূর্বে প্রস্তুতকৃত এই কপিগুলো হুবহু ডাউনলোড করা যাবে।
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
