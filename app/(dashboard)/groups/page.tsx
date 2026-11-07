import { getCurrentActor } from "@/server/auth";
import { assertPermission } from "@/server/authorization";
import { hasPermission } from "@/domain/authorization";
import {
  listGroups,
  listEligibleLeaders,
  countEligibleLeaders,
} from "@/features/groups/services/group-service";
import { GroupDirectoryTable } from "@/features/groups/components/group-directory-table";
import { CreateGroupDialog } from "@/features/groups/components/create-group-dialog";
import { redirect } from "next/navigation";
import { getServerTranslation } from "@/lib/i18n/server";
import { Badge } from "@/components/ui/badge";
import { enToBnDigits } from "@/domain/reports/badge-type-mapper";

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

  const [{ locale, t }, allGroups, eligibleLeaders, totalEligibleCount] = await Promise.all([
    getServerTranslation(),
    listGroups(),
    canCreate ? listEligibleLeaders(undefined, 30) : Promise.resolve([]),
    canCreate ? countEligibleLeaders() : Promise.resolve(0),
  ]);

  const totalMembers = allGroups.reduce((acc, g) => acc + g.memberCount, 0);

  return (
    <div className="flex-1 flex flex-col min-h-0 md:h-full gap-2 sm:gap-2.5">
      {/* Page Header */}
      <div className="shrink-0 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="flex items-center gap-3">
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-foreground text-balance">
              {t.groups.title}
            </h1>
            <Badge variant="secondary" className="font-mono tabular-nums text-xs">
              {locale === "en"
                ? `Total: ${enToBnDigits(allGroups.length)} groups • ${enToBnDigits(totalMembers)} members`
                : `মোট: ${enToBnDigits(allGroups.length)}টি গ্রুপ • ${enToBnDigits(totalMembers)} জন সদস্য`}
            </Badge>
          </div>
          <p className="text-xs sm:text-sm text-muted-foreground mt-1 text-pretty leading-relaxed">
            {t.groups.description}
          </p>
        </div>
        <CreateGroupDialog
          eligibleLeaders={eligibleLeaders}
          totalEligibleCount={totalEligibleCount}
          canCreate={canCreate}
          defaultOpen={canCreate && isNewAction}
        />
      </div>

      {/* Group Directory Table */}
      <GroupDirectoryTable
        groups={allGroups}
        initialFilter={initialFilter}
        canManage={canManage}
        canCreate={canCreate}
      />
    </div>
  );
}
