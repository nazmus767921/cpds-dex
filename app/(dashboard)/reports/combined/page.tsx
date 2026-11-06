import { redirect } from "next/navigation";
import { getCurrentActor } from "@/server/auth";
import { hasPermission } from "@/domain/authorization";
import { getCurrentReportEvent } from "@/features/reports/services/report-event-service";
import { getCombinedReportData } from "@/features/reports/services/combined-report-service";
import { CombinedReportView } from "@/features/reports/components/combined-report-view";
import { Alert, AlertTitle, AlertDescription } from "@/components/ui/alert";
import { ShieldAlert } from "lucide-react";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "সম্মিলিত রিপোর্ট পর্যালোচনা | CPDS",
  description: "সম্মিলিত আনসার ও দায়িত্বশীল তালিকা পর্যালোচনা এবং PDF ও Excel ডাউনলোড",
};

export default async function CombinedReportPage() {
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
