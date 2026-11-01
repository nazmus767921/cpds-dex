import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ChevronRight, ArrowLeft, Eye } from "lucide-react";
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
import { RosterTable } from "@/features/groups/components/roster-table";
import { AddMemberDialog } from "@/features/groups/components/add-member-dialog";
import { Button } from "@/components/ui/button";

interface GroupDetailPageProps {
  params: Promise<{ id: string }>;
}

export async function generateMetadata({ params }: GroupDetailPageProps) {
  const { id } = await params;
  const group = await getGroupById(id);
  if (!group) return { title: "গ্রুপ পাওয়া যায়নি | CPDS" };
  return {
    title: `${group.leader.fullName} - গ্রুপ রোস্টার ব্যবস্থাপনা | CPDS`,
    description: `গ্রুপ লিডার ${group.leader.fullName} এর অধীনস্থ রোস্টার প্রশাসন`,
  };
}

export default async function GroupDetailPage({ params }: GroupDetailPageProps) {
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
    canManage ? listEligibleMembers(id) : Promise.resolve([]),
    canUpdate ? listEligibleLeaders() : Promise.resolve([]),
    listGroups(),
  ]);

  return (
    <div className="space-y-6">
      {/* Breadcrumb Navigation */}
      <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-xs text-muted-foreground">
        <Link href="/dashboard" className="hover:text-foreground transition-colors">
          ড্যাশবোর্ড
        </Link>
        <ChevronRight className="h-3 w-3" />
        <Link href="/groups" className="hover:text-foreground transition-colors">
          গ্রুপ ব্যবস্থাপনা
        </Link>
        <ChevronRight className="h-3 w-3" />
        <span className="text-foreground font-medium">
          {group.leader.fullName} (গ্রুপ বিস্তারিত)
        </span>
      </nav>

      {/* Page Title & Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex items-center gap-3">
          <Link href="/groups">
            <Button variant="outline" size="sm" className="h-9 w-9 p-0">
              <ArrowLeft className="h-4 w-4" />
              <span className="sr-only">গ্রুপ তালিকায় ফিরে যান</span>
            </Button>
          </Link>
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-foreground">
              গ্রুপ রোস্টার ব্যবস্থাপনা
            </h1>
            <p className="text-xs text-muted-foreground mt-0.5">
              লিডার: <span className="font-semibold text-foreground">{group.leader.fullName}</span>
              {group.leader.badgeNoOriginal && (
                <span className="ml-1 font-mono">(ব্যাজ: {group.leader.badgeNoOriginal})</span>
              )}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            nativeButton={false}
            className="font-semibold flex items-center gap-1.5 border-emerald-600 text-emerald-800 hover:bg-emerald-500/10"
            render={
              <Link href={`/reports/groups/${group.id}`} className="flex items-center gap-1.5">
                <Eye className="h-4 w-4 text-emerald-600" />
                <span>রিপোর্ট প্রিভিউ ও রপ্তানি</span>
              </Link>
            }
          />

          {canManage && (
            <AddMemberDialog
              groupId={group.id}
              eligibleCandidates={eligibleMembers}
              canAdd={canManage}
            />
          )}
        </div>
      </div>

      {/* Group Header Card */}
      <GroupHeaderCard
        group={group}
        eligibleLeaders={eligibleLeaders}
        canManage={canManage}
        canUpdate={canUpdate}
      />

      {/* Roster Table Section */}
      <div className="space-y-3 pt-2">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-lg font-bold text-foreground">
              গ্রুপ সদস্য তালিকা (রোস্টার)
            </h2>
            <p className="text-xs text-muted-foreground">
              সহকারী গ্রুপ লিডার তালিকার প্রথমে থাকবে এবং বাকি সদস্যরা স্বাভাবিক ব্যাজ নম্বর ক্রমানুসারে সজ্জিত থাকবে।
            </p>
          </div>
        </div>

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
