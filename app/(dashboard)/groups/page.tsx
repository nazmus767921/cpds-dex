import { getCurrentActor } from "@/server/auth";
import { assertPermission } from "@/server/authorization";
import { hasPermission } from "@/domain/authorization";
import { listGroups, listEligibleLeaders } from "@/features/groups/services/group-service";
import { GroupDirectoryTable } from "@/features/groups/components/group-directory-table";
import { CreateGroupDialog } from "@/features/groups/components/create-group-dialog";
import { Card, CardContent } from "@/components/ui/card";
import { UsersRound, UserCheck, AlertTriangle } from "lucide-react";
import { redirect } from "next/navigation";

export const metadata = {
  title: "গ্রুপ ব্যবস্থাপনা | CPDS",
  description: "প্রতিষ্ঠানের সকল গ্রুপের তালিকা ও রোস্টার প্রশাসন",
};

interface GroupsPageProps {
  searchParams?: Promise<{ [key: string]: string | string[] | undefined }>;
}

export default async function GroupsPage({ searchParams }: GroupsPageProps) {
  const actor = await getCurrentActor();
  if (!actor) {
    redirect("/login");
  }

  const resolvedSearchParams = searchParams ? await searchParams : {};
  const isNewAction = resolvedSearchParams.action === "new";

  // Ensure view permission
  assertPermission(actor, "groups:view");

  const canCreate = hasPermission(actor.role, "groups:create");

  const [allGroups, eligibleLeaders] = await Promise.all([
    listGroups(),
    canCreate ? listEligibleLeaders() : Promise.resolve([]),
  ]);

  const totalMembers = allGroups.reduce((acc, g) => acc + g.memberCount, 0);
  const groupsNeedingAssistant = allGroups.filter(
    (g) => !g.assistantLeader
  ).length;

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">
            গ্রুপ ব্যবস্থাপনা
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            প্রতিষ্ঠানের সকল গ্রুপের তালিকা, লিডার তথ্য এবং সদস্য রোস্টার পরিচালনা
            করুন।
          </p>
        </div>
        <CreateGroupDialog
          eligibleLeaders={eligibleLeaders}
          canCreate={canCreate}
          defaultOpen={canCreate && isNewAction}
        />
      </div>

      {/* Metrics Row */}
      <div className="grid gap-4 grid-cols-1 sm:grid-cols-3">
        <Card>
          <CardContent className="p-4 flex items-center justify-between">
            <div>
              <p className="text-xs font-medium text-muted-foreground">
                মোট সক্রিয় গ্রুপ
              </p>
              <h3 className="text-2xl font-bold text-foreground mt-1 tabular-nums">
                {allGroups.length}
              </h3>
            </div>
            <div className="p-2.5 bg-primary/10 rounded-lg text-primary">
              <UsersRound className="h-5 w-5" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4 flex items-center justify-between">
            <div>
              <p className="text-xs font-medium text-muted-foreground">
                মোট অন্তর্ভুক্ত সদস্য
              </p>
              <h3 className="text-2xl font-bold text-foreground mt-1 tabular-nums">
                {totalMembers} জন
              </h3>
            </div>
            <div className="p-2.5 bg-emerald-500/10 rounded-lg text-emerald-600 dark:text-emerald-400">
              <UserCheck className="h-5 w-5" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4 flex items-center justify-between">
            <div>
              <p className="text-xs font-medium text-muted-foreground">
                সহকারী লিডার নির্ধারণ বাকি
              </p>
              <h3 className="text-2xl font-bold text-foreground mt-1 tabular-nums">
                {groupsNeedingAssistant} টি
              </h3>
            </div>
            <div className="p-2.5 bg-amber-500/10 rounded-lg text-amber-600 dark:text-amber-400">
              <AlertTriangle className="h-5 w-5" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Group Directory Table */}
      <GroupDirectoryTable groups={allGroups} />
    </div>
  );
}
