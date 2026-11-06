import { redirect } from "next/navigation";
import { getCurrentActor } from "@/server/auth";
import { hasPermission } from "@/domain/authorization";
import { getCurrentReportEvent } from "@/features/reports/services/report-event-service";
import { getCombinedReportData } from "@/features/reports/services/combined-report-service";
import { getAllGroupsReportData } from "@/features/reports/services/group-report-service";
import { listReportRuns } from "@/features/reports/services/snapshot-service";
import { groupReadinessIssues } from "@/features/reports/lib/issue-fix-links";
import { ReportCentreView } from "@/features/reports/components/report-centre-view";
import { Alert, AlertTitle, AlertDescription } from "@/components/ui/alert";
import { ShieldAlert } from "lucide-react";
import { db } from "@/server/db";
import { people } from "@/server/db/schema";
import { eq } from "drizzle-orm";

export const dynamic = "force-dynamic";

export default async function ReportsPage() {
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

  const canConfigure = hasPermission(actor.role, "reports:configure");

  const [currentEvent, combinedPayload, allGroupsPayload, recentRunsResult, activeBadges] =
    await Promise.all([
      getCurrentReportEvent(actor),
      getCombinedReportData(actor, { includeRows: false }),
      getAllGroupsReportData(actor),
      listReportRuns({ page: 1, pageSize: 5 }, actor),
      db
        .select({ badgeNoOriginal: people.badgeNoOriginal })
        .from(people)
        .where(eq(people.status, "active")),
    ]);

  const groupIssuesList = allGroupsPayload.groups.map((g) => ({
    groupId: g.groupId,
    groupName: g.groupName,
    issues: g.issues,
  }));

  const groupedIssues = groupReadinessIssues(
    combinedPayload.readiness.issues,
    groupIssuesList
  );

  return (
    <ReportCentreView
      initialEvent={currentEvent}
      canConfigure={canConfigure}
      combinedPayload={combinedPayload}
      allGroups={allGroupsPayload.groups}
      groupedIssues={groupedIssues}
      recentRuns={recentRunsResult.runs}
      personnelBadges={activeBadges}
    />
  );
}
