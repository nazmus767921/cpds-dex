import { redirect, notFound } from "next/navigation";
import { getCurrentActor } from "@/server/auth";
import { hasPermission } from "@/domain/authorization";
import { getReportRunById } from "@/features/reports/services/snapshot-service";
import { SnapshotDetailView } from "@/features/reports/components/snapshot-detail-view";
import { Alert, AlertTitle, AlertDescription } from "@/components/ui/alert";
import { ShieldAlert } from "lucide-react";
import { SetBreadcrumbTitle } from "@/components/layout/breadcrumb-context";

export const dynamic = "force-dynamic";

interface SnapshotDetailPageProps {
  params: Promise<{ id: string }>;
}

export default async function SnapshotDetailPage(props: SnapshotDetailPageProps) {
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
          প্রতিবেদন বিবরণী দেখার অনুমতি নেই।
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
      <SetBreadcrumbTitle title="সংরক্ষিত কপি" segment={id} />
      <SnapshotDetailView
        detail={detail}
        canExport={canExport}
      />
    </>
  );
}
