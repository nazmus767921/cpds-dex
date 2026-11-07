import { redirect } from "next/navigation";
import { getCurrentActor } from "@/server/auth";
import { hasPermission } from "@/domain/authorization";
import { getCombinedReportData } from "@/features/reports/services/combined-report-service";
import { getAllGroupsReportData } from "@/features/reports/services/group-report-service";
import { getCurrentReportEvent } from "@/features/reports/services/report-event-service";
import { groupReadinessIssues } from "@/features/reports/lib/issue-fix-links";
import { computeBadgeAuditStats } from "@/domain/people/badge-audit-service";
import { db } from "@/server/db";
import { people } from "@/server/db/schema";
import { eq } from "drizzle-orm";
import { DashboardView } from "@/features/dashboard/components/dashboard-view";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const actor = await getCurrentActor();
  if (!actor) {
    redirect("/login");
  }

  // Fetch report data & group readiness using existing services (skip row compilation for dashboard metrics)
  const [combinedPayload, allGroupsPayload, reportEvent, activeBadges] = await Promise.all([
    getCombinedReportData(actor, { includeRows: false }),
    getAllGroupsReportData(actor),
    getCurrentReportEvent(actor),
    db
      .select({ badgeNoOriginal: people.badgeNoOriginal })
      .from(people)
      .where(eq(people.status, "active")),
  ]);

  const badgeAudit = computeBadgeAuditStats(
    activeBadges,
    reportEvent.departmentBadgePrefix || "১৬/"
  );

  const { readiness } = combinedPayload;
  const { totalGroups, groups } = allGroupsPayload;

  // Group issues with fix links
  const groupIssuesList = groups.map((g) => ({
    groupId: g.groupId,
    groupName: g.groupName,
    issues: g.issues,
  }));
  const groupedIssues = groupReadinessIssues(readiness.issues, groupIssuesList);

  // Evaluate step completion rules from §5.2
  // 1. active people > 0
  const step1Done = readiness.totalActivePersonnel > 0;

  // 2. deputyHead >= 1 and no MISSING_DEPUTY_HEAD
  const step2Done =
    readiness.tierCounts.deputyHead >= 1 &&
    !readiness.issues.some((i) => i.code === "MISSING_DEPUTY_HEAD");

  // 3. active groups > 0
  const step3Done = totalGroups > 0;

  // 4. no warning or error issues
  const step4Done = groupedIssues.length === 0;

  // 5. report ready to export (when 1-4 pass)
  const step5Done = step1Done && step2Done && step3Done && step4Done;

  const stepsCompletedCount = [
    step1Done,
    step2Done,
    step3Done,
    step4Done,
    step5Done,
  ].filter(Boolean).length;
  const progressPercent = Math.round((stepsCompletedCount / 5) * 100);

  // Permission flags
  const canCreatePeople = hasPermission(actor.role, "people:create");
  const canCreateGroup = hasPermission(actor.role, "groups:create");
  const canImport = hasPermission(actor.role, "imports:manage");
  const canExportReport = hasPermission(actor.role, "reports:export");
  const canManageSettings = hasPermission(actor.role, "settings:manage");

  return (
    <DashboardView
      reportEvent={reportEvent}
      totalActivePersonnel={readiness.totalActivePersonnel}
      deputyHeadCount={readiness.tierCounts.deputyHead}
      assistantDeputyHeadCount={readiness.tierCounts.assistantDeputyHead}
      totalGroups={totalGroups}
      totalMembers={allGroupsPayload.totalMembers}
      groupedIssues={groupedIssues}
      step1Done={step1Done}
      step2Done={step2Done}
      step3Done={step3Done}
      step4Done={step4Done}
      step5Done={step5Done}
      stepsCompletedCount={stepsCompletedCount}
      progressPercent={progressPercent}
      permissions={{
        canCreatePeople,
        canCreateGroup,
        canImport,
        canExportReport,
        canManageSettings,
      }}
      missingBadgesCount={badgeAudit.missingCount}
    />
  );
}
