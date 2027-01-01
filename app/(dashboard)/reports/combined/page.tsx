import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";

import { getCurrentActor } from "@/server/auth";
import { hasPermission } from "@/domain/authorization";
import {
  getCachedCurrentReportEvent,
  getCachedCombinedReportData,
} from "@/server/cache/queries";
import {
  ArrowLeftIcon,
  ShieldAlertIcon,
  PrinterIcon,
  FilePdfIcon,
  SpreadsheetIcon,
} from "@/lib/icons";
import { CombinedReportView } from "@/features/reports/components/combined-report-view";
import { Alert, AlertTitle, AlertDescription } from "@/components/ui/alert";
import { Skeleton } from "@/components/ui/skeleton";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

export const metadata = {
  title: "সম্মিলিত রিপোর্ট পর্যালোচনা | CPDS",
  description: "সম্মিলিত আনসার ও দায়িত্বশীল তালিকা পর্যালোচনা এবং PDF ও Excel ডাউনলোড",
};

function CombinedReportSkeleton() {
  return (
    <div className="space-y-4 pb-8" aria-busy="true" aria-label="সম্মিলিত রিপোর্ট লোড হচ্ছে">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1.5">
          <Link
            href="/reports"
            className={buttonVariants({
              variant: "ghost",
              size: "sm",
              className: "h-8 px-2 text-xs text-muted-foreground gap-1.5",
            })}
          >
            <ArrowLeftIcon className="size-3.5" />
            <span>রিপোর্ট সেন্টারে ফিরুন</span>
          </Link>
          <div className="flex flex-wrap items-center gap-2.5 pt-0.5">
            <h1 className="text-xl sm:text-2xl font-semibold text-foreground">
              সম্মিলিত তালিকা পর্যালোচনা ও ডাউনলোড
            </h1>
            <Skeleton className="h-5 w-24 rounded-md" />
          </div>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 pt-1">
            <Skeleton className="h-3.5 w-36 rounded-sm" />
            <Skeleton className="h-3.5 w-28 rounded-sm" />
            <Skeleton className="h-3.5 w-24 rounded-sm" />
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <Button variant="outline" size="sm" disabled className="gap-1.5">
            <PrinterIcon className="size-3.5 text-muted-foreground" />
            <span>A4 মুদ্রণ ফ্রেম</span>
          </Button>
          <Button variant="outline" size="sm" disabled className="gap-1.5">
            <FilePdfIcon className="size-3.5 text-[var(--status-danger)]" />
            <span>PDF ডাউনলোড</span>
          </Button>
          <Button size="sm" disabled className="gap-1.5">
            <SpreadsheetIcon className="size-3.5" />
            <span>Excel ডাউনলোড</span>
          </Button>
        </div>
      </div>

      <Card className="bg-card border-border shadow-none overflow-hidden">
        <CardContent className="p-0">
          <div className="h-10 border-b border-border bg-muted/40 px-4 flex items-center gap-4">
            <Skeleton className="h-3.5 w-10 rounded-sm" />
            <Skeleton className="h-3.5 w-20 rounded-sm" />
            <Skeleton className="h-3.5 w-40 rounded-sm" />
            <Skeleton className="h-3.5 w-28 rounded-sm" />
            <Skeleton className="h-3.5 w-24 rounded-sm" />
          </div>
          <div className="divide-y divide-border">
            {[1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
              <div key={i} className="h-11 px-4 flex items-center gap-4">
                <Skeleton className="h-3.5 w-8 rounded-sm" />
                <Skeleton className="h-4 w-16 rounded-sm" />
                <Skeleton className="h-4 w-44 rounded-sm" />
                <Skeleton className="h-4 w-28 rounded-sm" />
                <Skeleton className="h-4 w-24 rounded-sm" />
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

async function CombinedReportLoader() {
  const actor = await getCurrentActor();
  if (!actor) {
    redirect("/login");
  }

  if (!hasPermission(actor.role, "reports:view")) {
    return (
      <Alert variant="destructive" className="p-6">
        <ShieldAlertIcon className="size-5 shrink-0" />
        <AlertTitle className="text-sm font-semibold">
          অনুমতি নেই
        </AlertTitle>
        <AlertDescription className="text-xs mt-1">
          রিপোর্ট দেখার অনুমতি আপনার একাউন্টে নেই।
        </AlertDescription>
      </Alert>
    );
  }

  const [currentEvent, combinedPayload] = await Promise.all([
    getCachedCurrentReportEvent(actor),
    getCachedCombinedReportData(actor),
  ]);

  return (
    <CombinedReportView
      initialEvent={currentEvent}
      payload={combinedPayload}
    />
  );
}

export default function CombinedReportPage() {
  return (
    <Suspense fallback={<CombinedReportSkeleton />}>
      <CombinedReportLoader />
    </Suspense>
  );
}
