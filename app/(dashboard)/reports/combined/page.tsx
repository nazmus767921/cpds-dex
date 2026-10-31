import { redirect } from "next/navigation";
import Link from "next/link";
import { FileText, Calendar, Building2, ChevronRight } from "lucide-react";
import { getCurrentActor } from "@/server/auth";
import { getCombinedReportData } from "@/features/reports/services/combined-report-service";
import { ReadinessAlertCard } from "@/features/reports/components/readiness-alert-card";
import { CombinedReportPreviewTable } from "@/features/reports/components/combined-report-preview-table";
import { Badge } from "@/components/ui/badge";

export const metadata = {
  title: "সম্মিলিত প্রতিবেদন ডেটা ইঞ্জিন | সিডিআইএস",
  description: "সম্মিলিত প্রতিবেদন ৪-স্তরীয় বিন্যাস ইঞ্জিন ও ডাটা স্বাস্থ্য প্রিভিউ",
};

export default async function CombinedReportPage() {
  const actor = await getCurrentActor();
  if (!actor) {
    redirect("/login");
  }

  const payload = await getCombinedReportData(actor);

  return (
    <div className="space-y-6">
      {/* Breadcrumb Navigation */}
      <nav aria-label="Breadcrumb" className="text-xs text-muted-foreground flex items-center gap-1.5">
        <Link href="/dashboard" className="hover:text-foreground transition-colors">
          ড্যাশবোর্ড
        </Link>
        <ChevronRight className="h-3 w-3" />
        <span>প্রতিবেদন ব্যবস্থাপনা</span>
        <ChevronRight className="h-3 w-3" />
        <span className="text-foreground font-medium">সম্মিলিত প্রতিবেদন</span>
      </nav>

      {/* Page Header */}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between border-b border-border pb-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold tracking-tight text-foreground">
              সম্মিলিত প্রতিবেদন ডেটা ইঞ্জিন
            </h1>
            <Badge variant="outline" className="bg-primary/10 text-primary border-primary/20 text-xs">
              ফেজ ৫
            </Badge>
          </div>
          <p className="text-xs sm:text-sm text-muted-foreground mt-1">
            অফিসিয়াল ৪-স্তরীয় পদবি বিন্যাস (উপ-প্রধান → সহকারী উপ-প্রধান → গ্রুপ লিডার → সাধারণ সদস্য) ও ধারাবাহিক ক্রমিক যাচাইকরণ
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

      {/* Ordered Roster Preview Table */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-semibold text-foreground flex items-center gap-2">
            <FileText className="h-4 w-4 text-primary" />
            <span>ধারাবাহিক সাজানো রোস্টার তালিকা ({payload.rows.length} জন)</span>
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
