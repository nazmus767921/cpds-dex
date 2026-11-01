import { redirect } from "next/navigation";
import { FileText, Calendar, Building2 } from "lucide-react";
import { getCurrentActor } from "@/server/auth";
import { getCombinedReportData } from "@/features/reports/services/combined-report-service";
import { ReadinessAlertCard } from "@/features/reports/components/readiness-alert-card";
import { CombinedReportPreviewTable } from "@/features/reports/components/combined-report-preview-table";
import { Badge } from "@/components/ui/badge";
import { enToBnDigits } from "@/domain/reports/badge-type-mapper";

export const metadata = {
  title: "সম্মিলিত রিপোর্ট | CPDS",
  description: "সম্মিলিত রিপোর্ট ও পদবি বিন্যাস প্রিভিউ",
};

export default async function CombinedReportPage() {
  const actor = await getCurrentActor();
  if (!actor) {
    redirect("/login");
  }

  const payload = await getCombinedReportData(actor);

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between border-b border-border pb-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-foreground">
              সম্মিলিত রিপোর্ট
            </h1>
          </div>
          <p className="text-xs sm:text-sm text-muted-foreground mt-1">
            অফিসিয়াল পদবি বিন্যাস ও ধারাবাহিক ক্রমিক যাচাইকরণ এবং ডাউনলোড।
          </p>
        </div>

        {/* Metadata info badges */}
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <Badge variant="secondary" className="flex items-center gap-1 text-muted-foreground">
            <Building2 className="h-3 w-3" />
            <span>{payload.metadata.divisionName}</span>
          </Badge>
          <Badge variant="secondary" className="flex items-center gap-1 text-muted-foreground font-mono tabular-nums">
            <Calendar className="h-3 w-3" />
            <span>{payload.metadata.reportDate}</span>
          </Badge>
        </div>
      </div>

      {/* Readiness Assessment & Health Panel */}
      <ReadinessAlertCard readiness={payload.readiness} />

      {/* Ordered Member Preview Table */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-semibold text-foreground flex items-center gap-2">
            <FileText className="h-4 w-4 text-primary" />
            <span>ধারাবাহিক সাজানো সদস্য তালিকা ({enToBnDigits(payload.rows.length)} জন)</span>
          </h2>
          <span className="text-xs text-muted-foreground">
            প্রাকৃতিক ব্যাজ নম্বর অনুক্রমে সাজানো
          </span>
        </div>

        <CombinedReportPreviewTable rows={payload.rows} metadata={payload.metadata} />
      </div>
    </div>
  );
}
