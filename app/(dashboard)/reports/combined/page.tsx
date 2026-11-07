import { Suspense } from "react";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { ShieldAlert } from "lucide-react";
import { getCurrentActor } from "@/server/auth";
import { hasPermission } from "@/domain/authorization";
import { getCurrentReportEvent } from "@/features/reports/services/report-event-service";
import { getCombinedReportData } from "@/features/reports/services/combined-report-service";
import { CombinedReportView } from "@/features/reports/components/combined-report-view";
import { Alert, AlertTitle, AlertDescription } from "@/components/ui/alert";
import { Skeleton } from "@/components/ui/skeleton";
import { Card, CardContent } from "@/components/ui/card";

export const metadata = {
  title: "সম্মিলিত রিপোর্ট পর্যালোচনা | CPDS",
  description: "সম্মিলিত আনসার ও দায়িত্বশীল তালিকা পর্যালোচনা এবং PDF ও Excel ডাউনলোড",
};

function CombinedReportSkeleton() {
  return (
    <div className="space-y-6 pb-8" aria-busy="true" aria-label="সম্মিলিত রিপোর্ট লোড হচ্ছে">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="space-y-2">
          <Skeleton className="h-7 w-64" />
          <Skeleton className="h-4 w-48" />
        </div>
        <div className="flex items-center gap-2">
          <Skeleton className="h-9 w-28" />
          <Skeleton className="h-9 w-28" />
        </div>
      </div>
      <Card className="bg-card border-border shadow-none">
        <CardContent className="p-6 space-y-4">
          <Skeleton className="h-10 w-full" />
          <Skeleton className="h-64 w-full" />
        </CardContent>
      </Card>
    </div>
  );
}

async function CombinedReportLoader() {
  await connection();
  const actor = await getCurrentActor();
  if (!actor) {
    redirect("/login");
  }

  if (!hasPermission(actor.role, "reports:view")) {
    return (
      <Alert variant="destructive" className="p-6">
        <ShieldAlert className="size-5 shrink-0" />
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
    getCurrentReportEvent(actor),
    getCombinedReportData(actor),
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
