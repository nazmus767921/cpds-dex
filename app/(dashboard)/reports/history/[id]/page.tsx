import { redirect, notFound } from "next/navigation";
import { getCurrentActor } from "@/server/auth";
import { hasPermission } from "@/domain/authorization";
import { getReportRunById } from "@/features/reports/services/snapshot-service";
import { SnapshotDetailView } from "@/features/reports/components/snapshot-detail-view";
import { Alert, AlertTitle, AlertDescription } from "@/components/ui/alert";
import { ShieldAlert } from "lucide-react";
import { SetBreadcrumbTitle } from "@/components/layout/breadcrumb-context";
import { getServerTranslation } from "@/lib/i18n/server";

export const dynamic = "force-dynamic";

interface SnapshotDetailPageProps {
  params: Promise<{ id: string }>;
}

export default async function SnapshotDetailPage(props: SnapshotDetailPageProps) {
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

  const { id } = await props.params;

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
