import { Suspense } from "react";
import { notFound, redirect } from "next/navigation";
import { connection } from "next/server";
import { getCurrentActor } from "@/server/auth";
import { assertPermission } from "@/server/authorization";
import { hasPermission } from "@/domain/authorization";
import {
  getGroupById,
  listEligibleLeaders,
  listEligibleMembers,
  listGroups,
} from "@/features/groups/services/group-service";
import { GroupDetailWorkspace } from "@/features/groups/components/group-detail-workspace";
import { SetBreadcrumbTitle } from "@/components/layout/breadcrumb-context";
import { buildGroupReportPayload } from "@/domain/reports/group-engine";
import { getCurrentReportEvent } from "@/features/reports/services/report-event-service";
import { Skeleton } from "@/components/ui/skeleton";

function GroupDetailSkeleton() {
  return (
    <div
      aria-busy="true"
      aria-label="গ্রুপ রস্টার লোড হচ্ছে"
      className="flex-1 flex flex-col gap-2.5 min-h-0 h-full"
    >
      {/* Header Skeleton matching GroupHeaderCard */}
      <div className="pb-2.5 border-b border-border flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="flex items-start gap-2.5">
          <Skeleton className="size-8 rounded-md shrink-0" />
          <div className="space-y-1.5">
            <div className="flex items-center gap-2">
              <Skeleton className="h-6 w-52 rounded-sm" />
              <Skeleton className="h-5 w-16 rounded-sm" />
            </div>
            <Skeleton className="h-4 w-44 rounded-sm" />
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Skeleton className="h-7 w-20 rounded-sm" />
          <Skeleton className="h-8 w-24 rounded-md" />
          <Skeleton className="h-8 w-32 rounded-md" />
          <Skeleton className="size-8 rounded-md" />
        </div>
      </div>

      {/* Express Check-in Skeleton */}
      <div className="rounded-lg border border-border bg-muted/25 px-2.5 py-1.5 flex items-center gap-2">
        <Skeleton className="h-4 w-24 rounded-sm hidden md:block" />
        <Skeleton className="h-8 flex-1 rounded-md" />
        <Skeleton className="h-8 w-28 rounded-md" />
        <Skeleton className="h-8 w-24 rounded-md" />
      </div>

      {/* Roster Toolbar Skeleton */}
      <div className="flex items-center justify-between gap-2.5">
        <Skeleton className="h-8 w-64 rounded-md" />
        <div className="flex items-center gap-2">
          <Skeleton className="h-4 w-24 rounded-sm" />
          <Skeleton className="h-8 w-28 rounded-md" />
        </div>
      </div>

      {/* Virtualized Ledger Frame Skeleton */}
      <div className="flex-1 min-h-0 rounded-lg border border-border bg-card overflow-hidden">
        <div className="h-10 bg-muted/65 border-b border-border px-3 flex items-center gap-4">
          <Skeleton className="h-3.5 w-10 rounded-sm" />
          <Skeleton className="h-3.5 w-20 rounded-sm" />
          <Skeleton className="h-3.5 w-16 rounded-sm" />
          <Skeleton className="h-3.5 w-28 rounded-sm" />
          <Skeleton className="h-3.5 w-40 rounded-sm" />
        </div>
        <div className="divide-y divide-border">
          {[1, 2, 3, 4, 5, 6, 7, 8].map((row) => (
            <div key={row} className="h-[44px] px-3 flex items-center gap-4">
              <Skeleton className="h-3.5 w-8 rounded-sm" />
              <Skeleton className="h-4 w-16 rounded-sm" />
              <Skeleton className="h-4 w-14 rounded-sm" />
              <Skeleton className="h-3.5 w-24 rounded-sm" />
              <Skeleton className="h-4 w-44 rounded-sm" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

interface GroupDetailPageProps {
  params: Promise<{ id: string }>;
  searchParams?: Promise<{ tab?: string }>;
}

export async function generateMetadata({ params }: GroupDetailPageProps) {
  await connection();
  const { id } = await params;
  const group = await getGroupById(id);
  if (!group) return { title: "গ্রুপ পাওয়া যায়নি | CPDS DEX" };
  return {
    title: `${group.leader.fullName} - গ্রুপ | CPDS DEX`,
    description: `গ্রুপ লিডার ${group.leader.fullName} এর অধীনস্থ আনসার তালিকা প্রশাসন`,
  };
}

async function GroupDetailLoader({ params, searchParams }: GroupDetailPageProps) {
  await connection();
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
  const reportPayload = buildGroupReportPayload({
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
  });

  return (
    <div className="flex-1 flex flex-col min-h-0 h-full">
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

export default function GroupDetailPage(props: GroupDetailPageProps) {
  return (
    <Suspense fallback={<GroupDetailSkeleton />}>
      <GroupDetailLoader {...props} />
    </Suspense>
  );
}
