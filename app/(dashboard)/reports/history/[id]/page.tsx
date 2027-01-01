import { Suspense } from "react";
import Link from "next/link";
import { redirect, notFound } from "next/navigation";
import { getCurrentActor } from "@/server/auth";
import { hasPermission } from "@/domain/authorization";
import { getCachedReportRunById } from "@/server/cache/queries";
import { SnapshotDetailView } from "@/features/reports/components/snapshot-detail-view";
import { Alert, AlertTitle, AlertDescription } from "@/components/ui/alert";

import { SetBreadcrumbTitle } from "@/components/layout/breadcrumb-context";
import { getServerTranslation } from "@/lib/i18n/server";
import { Skeleton } from "@/components/ui/skeleton";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { ArrowLeftIcon, ShieldAlertIcon } from "@/lib/icons";

interface SnapshotDetailPageProps {
  params: Promise<{ id: string }>;
}

function SnapshotDetailSkeleton() {
  return (
    <div className="space-y-6" aria-busy="true" aria-label="স্ন্যাপশট লোড হচ্ছে">
      <div className="flex items-center gap-2">
        <Link
          href="/reports/history"
          className={buttonVariants({ variant: "ghost", size: "sm", className: "h-8 gap-1 text-xs" })}
        >
          <ArrowLeftIcon className="size-3.5" />
          <span>রিপোর্ট ইতিহাসে ফিরুন</span>
        </Link>
      </div>

      {/* Overview Card matching SnapshotDetailView */}
      <Card className="border-border shadow-none">
        <CardHeader className="border-b border-border px-5 py-4">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div className="space-y-2">
              <div className="flex items-center gap-2 flex-wrap">
                <Skeleton className="h-6 w-52 rounded-sm" />
                <Skeleton className="h-5 w-28 rounded-md" />
              </div>
              <div className="flex items-center gap-3">
                <Skeleton className="h-3.5 w-32 rounded-sm" />
                <Skeleton className="h-3.5 w-24 rounded-sm" />
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Skeleton className="h-8 w-24 rounded-md" />
              <Skeleton className="h-8 w-24 rounded-md" />
            </div>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          <div className="h-10 border-b border-border bg-muted/40 px-4 flex items-center gap-4">
            <Skeleton className="h-3.5 w-10 rounded-sm" />
            <Skeleton className="h-3.5 w-20 rounded-sm" />
            <Skeleton className="h-3.5 w-40 rounded-sm" />
            <Skeleton className="h-3.5 w-28 rounded-sm" />
          </div>
          <div className="divide-y divide-border">
            {[1, 2, 3, 4, 5, 6].map((i) => (
              <div key={i} className="h-11 px-4 flex items-center gap-4">
                <Skeleton className="h-3.5 w-8 rounded-sm" />
                <Skeleton className="h-4 w-16 rounded-sm" />
                <Skeleton className="h-4 w-44 rounded-sm" />
                <Skeleton className="h-4 w-28 rounded-sm" />
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

async function SnapshotDetailLoader({ params }: SnapshotDetailPageProps) {
  const actor = await getCurrentActor();
  if (!actor) {
    redirect("/login");
  }

  const { t } = await getServerTranslation();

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

  const { id } = await params;

  let detail;
  try {
    detail = await getCachedReportRunById(id, actor);
  } catch {
    notFound();
  }

  const canExport = hasPermission(actor.role, "reports:export");

  return (
    <>
      <SetBreadcrumbTitle title={t.reports.archivedCopy} segment={id} />
      <SnapshotDetailView
        detail={detail}
        canExport={canExport}
      />
    </>
  );
}

export default function SnapshotDetailPage(props: SnapshotDetailPageProps) {
  return (
    <Suspense fallback={<SnapshotDetailSkeleton />}>
      <SnapshotDetailLoader {...props} />
    </Suspense>
  );
}
