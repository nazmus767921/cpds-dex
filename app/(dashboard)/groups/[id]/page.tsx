import { notFound, redirect } from "next/navigation";
import { getCurrentActor } from "@/server/auth";
import { assertPermission } from "@/server/authorization";
import { hasPermission } from "@/domain/authorization";
import {
  getGroupById,
  listEligibleMembers,
  listEligibleLeaders,
  listGroups,
} from "@/features/groups/services/group-service";
import { GroupDetailWorkspace } from "@/features/groups/components/group-detail-workspace";
import { SetBreadcrumbTitle } from "@/components/layout/breadcrumb-context";
import { buildGroupReportPayload } from "@/domain/reports/group-engine";
import { getCurrentReportEvent } from "@/features/reports/services/report-event-service";

interface GroupDetailPageProps {
  params: Promise<{ id: string }>;
  searchParams?: Promise<{ tab?: string }>;
}

export async function generateMetadata({ params }: GroupDetailPageProps) {
  const { id } = await params;
  const group = await getGroupById(id);
  if (!group) return { title: "গ্রুপ পাওয়া যায়নি | CPDS DEX" };
  return {
    title: `${group.leader.fullName} - গ্রুপ | CPDS DEX`,
    description: `গ্রুপ লিডার ${group.leader.fullName} এর অধীনস্থ আনসার তালিকা প্রশাসন`,
  };
}

export default async function GroupDetailPage({
  params,
  searchParams,
}: GroupDetailPageProps) {
  const actor = await getCurrentActor();
  if (!actor) {
    redirect("/login");
  }

  assertPermission(actor, "groups:view");

  const { id } = await params;
  const resolvedSearchParams = searchParams ? await searchParams : {};
  const group = await getGroupById(id);
  if (!group) {
    notFound();
  }

  const canManage = hasPermission(actor.role, "groups:assign");
  const canUpdate = hasPermission(actor.role, "groups:update");

  const [eligibleMembers, eligibleLeaders, allGroups, reportEvent] = await Promise.all([
    canManage ? listEligibleMembers(id, undefined, 10) : Promise.resolve([]),
    canUpdate ? listEligibleLeaders(undefined, 30) : Promise.resolve([]),
    listGroups(),
    getCurrentReportEvent(),
  ]);

  // Compute report payload, issues, and preview rows using the pure domain report engine
  const reportPayload = buildGroupReportPayload(
    {
      id: group.id,
      name: group.leader.fullName,
      leader: {
        id: group.leader.id,
        name: group.leader.fullName,
        badgeNo: group.leader.badgeNoOriginal,
        phone: group.leader.phone,
        ansarId: group.leader.ansarId,
      },
      exportSlugOverride: group.exportSlugOverride,
      members: group.rosterMembers.map((m) => ({
        id: m.id,
        personId: m.personId,
        name: m.name,
        badgeNo: m.badgeNo,
        ansarId: m.ansarId,
        codeNo: m.codeNo,
        phone: m.phone,
        fatherName: m.fatherName,
        motherName: m.motherName,
        membershipRole: m.membershipRole,
        sortOrder: m.sortOrder,
      })),
    }
  );

  return (
    <div className="space-y-6 pb-12 sm:pb-16">
      <SetBreadcrumbTitle title={group.leader.fullName} segment={id} />

      <GroupDetailWorkspace
        group={group}
        eligibleLeaders={eligibleLeaders}
        eligibleMembers={eligibleMembers}
        allGroups={allGroups}
        canManage={canManage}
        canUpdate={canUpdate}
        readinessIssues={reportPayload.issues}
        previewRows={reportPayload.rows}
        departmentBadgePrefix={reportEvent.departmentBadgePrefix}
      />
    </div>
  );
}
