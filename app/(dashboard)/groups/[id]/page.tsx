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
import { GroupHeaderCard } from "@/features/groups/components/group-header-card";
import { InlineAddMember } from "@/features/groups/components/inline-add-member";
import { RosterTable } from "@/features/groups/components/roster-table";
import { SetBreadcrumbTitle } from "@/components/layout/breadcrumb-context";
import { buildGroupReportPayload } from "@/domain/reports/group-engine";

interface GroupDetailPageProps {
  params: Promise<{ id: string }>;
}

export async function generateMetadata({ params }: GroupDetailPageProps) {
  const { id } = await params;
  const group = await getGroupById(id);
  if (!group) return { title: "গ্রুপ পাওয়া যায়নি | CPDS" };
  return {
    title: `${group.leader.fullName} - গ্রুপ | CPDS`,
    description: `গ্রুপ লিডার ${group.leader.fullName} এর অধীনস্থ সদস্য তালিকা প্রশাসন`,
  };
}

export default async function GroupDetailPage({
  params,
}: GroupDetailPageProps) {
  const actor = await getCurrentActor();
  if (!actor) {
    redirect("/login");
  }

  assertPermission(actor, "groups:view");

  const { id } = await params;
  const group = await getGroupById(id);
  if (!group) {
    notFound();
  }

  const canManage = hasPermission(actor.role, "groups:assign");
  const canUpdate = hasPermission(actor.role, "groups:update");

  const [eligibleMembers, eligibleLeaders, allGroups] = await Promise.all([
    canManage ? listEligibleMembers(id, undefined, 10) : Promise.resolve([]),
    canUpdate ? listEligibleLeaders() : Promise.resolve([]),
    listGroups(),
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
        codeNo: null,
        phone: m.phone,
        fatherName: m.fatherName,
        motherName: m.motherName,
        membershipRole: m.membershipRole,
        sortOrder: m.sortOrder,
      })),
    }
  );

  return (
    <div className="space-y-6">
      <SetBreadcrumbTitle title={group.leader.fullName} segment={id} />

      {/* Top Header Card (Leader info, Readiness chip, Download menu, ⋯ options, Readiness warning, Assistant summary) */}
      <GroupHeaderCard
        group={group}
        eligibleLeaders={eligibleLeaders}
        canManage={canManage}
        canUpdate={canUpdate}
        readinessIssues={reportPayload.issues}
        previewRows={reportPayload.rows}
      />

      {/* Inline Multi-Add Member Bar */}
      {canManage && (
        <InlineAddMember
          groupId={group.id}
          eligibleCandidates={eligibleMembers}
          canAdd={canManage}
        />
      )}

      {/* Member Roster Table */}
      <div className="space-y-3">
        <RosterTable
          groupId={group.id}
          members={group.rosterMembers}
          allGroups={allGroups}
          canManage={canManage}
        />
      </div>
    </div>
  );
}
