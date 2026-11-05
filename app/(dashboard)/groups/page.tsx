import { getCurrentActor } from "@/server/auth";
import { assertPermission } from "@/server/authorization";
import { hasPermission } from "@/domain/authorization";
import {
  listGroups,
  listEligibleLeaders,
} from "@/features/groups/services/group-service";
import { GroupDirectoryTable } from "@/features/groups/components/group-directory-table";
import { CreateGroupDialog } from "@/features/groups/components/create-group-dialog";
import { redirect } from "next/navigation";

export const metadata = {
  title: "গ্রুপ | CPDS DEX",
  description: "দরবারের সকল গ্রুপের তালিকা ও আনসার প্রশাসন",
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
  const initialFilter =
    typeof resolvedSearchParams.filter === "string"
      ? resolvedSearchParams.filter
      : "all";

  // Ensure view permission
  assertPermission(actor, "groups:view");

  const canCreate = hasPermission(actor.role, "groups:create");
  const canManage = hasPermission(actor.role, "groups:assign");

  const [allGroups, eligibleLeaders] = await Promise.all([
    listGroups(),
    canCreate ? listEligibleLeaders() : Promise.resolve([]),
  ]);

  return (
    <div className="flex-1 flex flex-col min-h-0 md:h-full gap-3 sm:gap-4">
      {/* Page Header */}
      <div className="shrink-0 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-foreground">
            গ্রুপ
          </h1>
          <p className="text-xs sm:text-sm text-muted-foreground mt-1">
            দরবারের সকল গ্রুপের তালিকা, লিডার তথ্য এবং আনসার বণ্টন পরিচালনা করুন।
          </p>
        </div>
        <CreateGroupDialog
          eligibleLeaders={eligibleLeaders}
          canCreate={canCreate}
          defaultOpen={canCreate && isNewAction}
        />
      </div>

      {/* Group Directory Table */}
      <GroupDirectoryTable
        groups={allGroups}
        initialFilter={initialFilter}
        canManage={canManage}
      />
    </div>
  );
}
