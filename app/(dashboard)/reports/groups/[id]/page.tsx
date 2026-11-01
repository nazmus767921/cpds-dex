import { requirePermission } from "@/server/authorization";
import { getGroupReportData } from "@/features/reports/services/group-report-service";
import { GroupReportPreviewTable } from "@/features/reports/components/group-report-preview-table";
import { GroupReadinessCard } from "@/features/reports/components/group-readiness-card";
import { GroupExportDialog } from "@/features/reports/components/group-export-dialog";
import { Button } from "@/components/ui/button";
import { ChevronLeft, FileSpreadsheet, Users } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { SetBreadcrumbTitle } from "@/components/layout/breadcrumb-context";

interface GroupReportPageProps {
  params: Promise<{ id: string }>;
}

export const metadata = {
  title: "গ্রুপ রিপোর্ট প্রিভিউ | CPDS",
};

export default async function IndividualGroupReportPage({
  params,
}: GroupReportPageProps) {
  const actor = await requirePermission("reports:view");
  const { id } = await params;

  let payload;
  try {
    payload = await getGroupReportData(id, actor);
  } catch (err: unknown) {
    console.error("Error loading group report data:", err);
    notFound();
  }

  return (
    <div className="space-y-6">
      <SetBreadcrumbTitle title={payload.exportSlug} segment={id} />
      {/* Top Header & Breadcrumb */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <Button
              variant="ghost"
              size="sm"
              nativeButton={false}
              render={
                <Link href="/reports/groups" className="flex items-center gap-1 text-muted-foreground hover:text-foreground">
                  <ChevronLeft className="h-4 w-4" />
                  <span>গ্রুপ তালিকা</span>
                </Link>
              }
            />
            <span className="text-muted-foreground">/</span>
            <span className="text-sm font-medium font-mono text-foreground">
              {payload.exportSlug}
            </span>
          </div>

          <h1 className="text-2xl font-bold tracking-tight text-foreground flex items-center gap-2">
            <Users className="h-6 w-6 text-primary" />
            <span>গ্রুপ প্রতিবেদন প্রিভিউ ({payload.exportSlug})</span>
          </h1>
          <p className="text-sm text-muted-foreground">
            এই প্রতিবেদনে গ্রুপ লিডারের তথ্য মুদ্রিত থাকবে না। ১ম সারিতে সহকারী গ্রুপ লিডার এবং পরবর্তী সারিসমূহে সাধারণ সদস্যরা ব্যাজ অনুযায়ী সজ্জিত।
          </p>
        </div>

        <div className="flex items-center gap-3">
          <GroupExportDialog
            mode="single"
            groupId={payload.groupId}
            exportSlug={payload.exportSlug}
            initialMetadata={payload.metadata}
          />
        </div>
      </div>

      {/* Readiness & Leader Card */}
      <GroupReadinessCard payload={payload} />

      {/* Roster Preview Table */}
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold flex items-center gap-2">
            <FileSpreadsheet className="h-5 w-5 text-muted-foreground" />
            <span>মুদ্রিত রোস্টার টেবিল প্রিভিউ (Print Roster Preview)</span>
          </h2>
          <span className="text-xs text-muted-foreground font-mono">
            {payload.rows.length} টি রেকর্ড
          </span>
        </div>

        <GroupReportPreviewTable rows={payload.rows} />
      </div>
    </div>
  );
}
