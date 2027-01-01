import { Suspense } from "react";
import { redirect } from "next/navigation";

import { getCurrentActor } from "@/server/auth";
import { assertPermission } from "@/server/authorization";
import { hasPermission } from "@/domain/authorization";
import {
  getCachedGroupsList,
  getCachedEligibleLeaders,
  getCachedEligibleLeadersCount,
  getCachedCurrentReportEvent,
} from "@/server/cache/queries";
import { SearchIcon, AddIcon } from "@/lib/icons";
import { GroupDirectoryTable } from "@/features/groups/components/group-directory-table";
import { CreateGroupDialog } from "@/features/groups/components/create-group-dialog";
import { getServerTranslation } from "@/lib/i18n/server";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Skeleton } from "@/components/ui/skeleton";
import { enToBnDigits } from "@/domain/reports/badge-type-mapper";

export const metadata = {
  title: "গ্রুপ | CPDS DEX",
  description: "দরবারের সকল গ্রুপের তালিকা ও আনসার প্রশাসন",
};

interface GroupsPageProps {
  searchParams?: Promise<{ [key: string]: string | string[] | undefined }>;
}

function GroupDirectorySkeleton() {
  return (
    <div
      className="command-sheet flex-1 flex flex-col min-h-0 md:h-full"
      aria-busy="true"
      aria-label="গ্রুপ তালিকা লোড হচ্ছে"
    >
      {/* Unified Command Sheet Header matching GroupsContentLoader */}
      <div className="command-sheet-header shrink-0">
        <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-0.5 min-w-0">
          <h1 className="text-base sm:text-[17px] font-semibold text-foreground leading-snug">
            গ্রুপ
          </h1>
          <Badge variant="secondary" className="font-mono tabular-nums">
            <Skeleton className="h-3.5 w-6 inline-block align-middle mx-0.5" />টি গ্রুপ ·{" "}
            <Skeleton className="h-3.5 w-8 inline-block align-middle mx-0.5" /> জন
          </Badge>
          <span className="hidden lg:inline text-xs text-muted-foreground">
            · দরবারের সকল গ্রুপের তালিকা ও আনসার প্রশাসন
          </span>
        </div>

        <Button size="sm" disabled>
          <AddIcon className="size-3.5" aria-hidden="true" />
          <span>নতুন গ্রুপ</span>
        </Button>
      </div>

      {/* Fused Command Sheet Toolbar matching GroupDirectoryTable */}
      <div className="command-sheet-toolbar shrink-0 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1 max-w-sm">
          <SearchIcon className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 size-3.5 text-muted-foreground" />
          <Input
            placeholder="লিডার, সহকারী বা ব্যাজ দিয়ে খুঁজুন..."
            disabled
            className="pl-8 pr-8 h-8 text-base sm:text-sm bg-card"
          />
        </div>
        <div className="flex items-center gap-1.5 flex-wrap">
          <Button variant="secondary" size="sm" disabled className="h-8 text-xs gap-1.5">
            <span>সব</span>
            <Skeleton className="h-3 w-4 inline-block" />
          </Button>
          <Button variant="outline" size="sm" disabled className="h-8 text-xs gap-1.5">
            <span>সহকারী প্রয়োজন</span>
            <Skeleton className="h-3 w-4 inline-block" />
          </Button>
          <Button variant="outline" size="sm" disabled className="h-8 text-xs gap-1.5">
            <span>আনসার নেই</span>
            <Skeleton className="h-3 w-4 inline-block" />
          </Button>
        </div>
      </div>

      {/* Fused Table Body */}
      <div className="flex-1 min-h-[360px] overflow-hidden bg-card">
        <Table noContainer className="table-fixed min-w-[768px] w-full border-collapse">
          <TableHeader className="sticky top-0 z-20 bg-card">
            <TableRow className="bg-muted/40 hover:bg-muted/40 h-10">
              <TableHead className="w-14 text-center text-xs font-bold">ক্র.</TableHead>
              <TableHead className="text-xs font-bold">গ্রুপ লিডার</TableHead>
              <TableHead className="w-28 sm:w-32 text-center text-xs font-bold">ব্যাজ নং</TableHead>
              <TableHead className="text-xs font-bold">সহকারী লিডার</TableHead>
              <TableHead className="text-center text-xs font-bold">আনসার সংখ্যা</TableHead>
              <TableHead className="w-10 pr-4 text-right">
                <span className="sr-only">বিস্তারিত</span>
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody className="divide-y divide-border">
            {[1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
              <TableRow key={i} className="h-[50px]">
                <TableCell className="w-14 text-center">
                  <Skeleton className="h-4 w-6 mx-auto rounded-sm" />
                </TableCell>
                <TableCell>
                  <div className="space-y-1">
                    <Skeleton className="h-4 w-32 rounded-sm" />
                    <Skeleton className="h-3 w-20 rounded-sm" />
                  </div>
                </TableCell>
                <TableCell className="w-28 sm:w-32 text-center">
                  <Skeleton className="h-5 w-16 mx-auto rounded-md" />
                </TableCell>
                <TableCell>
                  <div className="space-y-1">
                    <Skeleton className="h-4 w-28 rounded-sm" />
                    <Skeleton className="h-3 w-16 rounded-sm" />
                  </div>
                </TableCell>
                <TableCell className="text-center">
                  <Skeleton className="h-6 w-14 mx-auto rounded-md" />
                </TableCell>
                <TableCell className="w-10 pr-4 text-right">
                  <Skeleton className="size-4 ml-auto rounded-sm" />
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}

async function GroupsContentLoader({ searchParams }: GroupsPageProps) {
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
  const canEditBadge = hasPermission(actor.role, "people:update");

  const [{ locale, t }, allGroups, eligibleLeaders, totalEligibleCount, reportEvent] = await Promise.all([
    getServerTranslation(),
    getCachedGroupsList(),
    canCreate ? getCachedEligibleLeaders(undefined, 30) : Promise.resolve([]),
    canCreate ? getCachedEligibleLeadersCount() : Promise.resolve(0),
    getCachedCurrentReportEvent(actor),
  ]);

  const totalMembers = allGroups.reduce((acc, g) => acc + g.memberCount, 0);

  return (
    <div className="command-sheet flex-1 flex flex-col min-h-0 md:h-full">
      {/* Unified Command Sheet Header */}
      <div className="command-sheet-header shrink-0">
        <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-0.5 min-w-0">
          <h1 className="text-base sm:text-[17px] font-semibold text-foreground leading-snug">
            {t.groups.title}
          </h1>
          <Badge variant="secondary" className="font-mono tabular-nums">
            {locale === "en"
              ? `${allGroups.length} groups · ${totalMembers} members`
              : `${enToBnDigits(allGroups.length)}টি গ্রুপ · ${enToBnDigits(totalMembers)} জন`}
          </Badge>
          <span className="hidden lg:inline text-xs text-muted-foreground">
            · {t.groups.description}
          </span>
        </div>
        <CreateGroupDialog
          eligibleLeaders={eligibleLeaders}
          totalEligibleCount={totalEligibleCount}
          canCreate={canCreate}
          defaultOpen={canCreate && isNewAction}
        />
      </div>

      {/* Group Directory Table fused inside the same Command Sheet */}
      <GroupDirectoryTable
        groups={allGroups}
        initialFilter={initialFilter}
        canManage={canManage}
        canCreate={canCreate}
        canEditBadge={canEditBadge}
        departmentBadgePrefix={reportEvent.departmentBadgePrefix}
      />
    </div>
  );
}

export default function GroupsPage({ searchParams }: GroupsPageProps) {
  return (
    <div className="flex-1 flex flex-col min-h-0 md:h-full gap-2 sm:gap-2.5">
      <Suspense fallback={<GroupDirectorySkeleton />}>
        <GroupsContentLoader searchParams={searchParams} />
      </Suspense>
    </div>
  );
}
