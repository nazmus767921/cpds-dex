import { Suspense } from "react";
import { redirect, notFound } from "next/navigation";
import { connection } from "next/server";
import { getCurrentActor } from "@/server/auth";
import { hasPermission } from "@/domain/authorization";
import { getReportRunById } from "@/features/reports/services/snapshot-service";
import { SnapshotDetailView } from "@/features/reports/components/snapshot-detail-view";
import { Alert, AlertTitle, AlertDescription } from "@/components/ui/alert";
import { ShieldAlert } from "lucide-react";
import { SetBreadcrumbTitle } from "@/components/layout/breadcrumb-context";
import { getServerTranslation } from "@/lib/i18n/server";
import { Skeleton } from "@/components/ui/skeleton";
import { Card, CardContent } from "@/components/ui/card";

interface SnapshotDetailPageProps {
  params: Promise<{ id: string }>;
}

function SnapshotDetailSkeleton() {
  return (
    <div className="space-y-6" aria-busy="true" aria-label="স্ন্যাপশট লোড হচ্ছে">
      <div className="space-y-2">
        <Skeleton className="h-7 w-64" />
        <Skeleton className="h-4 w-40" />
      </div>
      <Card className="bg-card border-border shadow-none">
        <CardContent className="p-6 space-y-4">
          <Skeleton className="h-6 w-36" />
          <Skeleton className="h-48 w-full" />
        </CardContent>
      </Card>
    </div>
  );
}

async function SnapshotDetailLoader({ params }: SnapshotDetailPageProps) {
  await connection();
  const actor = await getCurrentActor();
  if (!actor) {
    redirect("/login");
  }

  const { t } = await getServerTranslation();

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

  const { id } = await params;

  let detail;
  try {
    detail = await getReportRunById(id, actor);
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
