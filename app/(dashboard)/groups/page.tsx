import { Suspense } from "react";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { Search, Plus } from "lucide-react";
import { getCurrentActor } from "@/server/auth";
import { assertPermission } from "@/server/authorization";
import { hasPermission } from "@/domain/authorization";
import {
  listGroups,
  listEligibleLeaders,
  countEligibleLeaders,
} from "@/features/groups/services/group-service";
import { getCurrentReportEvent } from "@/features/reports/services/report-event-service";
import { GroupDirectoryTable } from "@/features/groups/components/group-directory-table";
import { CreateGroupDialog } from "@/features/groups/components/create-group-dialog";
import { getServerTranslation } from "@/lib/i18n/server";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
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
    <div className="flex-1 flex flex-col min-h-0 md:h-full gap-2 sm:gap-2.5" aria-busy="true" aria-label="গ্রুপ তালিকা লোড হচ্ছে">
      {/* Header Badges & Actions — Static typography rendered immediately during prerender / loading */}
      <div className="shrink-0 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="flex items-center gap-3">
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-foreground text-balance">
              গ্রুপ
            </h1>
            <Badge variant="secondary" className="font-mono tabular-nums text-xs">
              মোট: <Skeleton className="h-3.5 w-6 inline-block align-middle mx-1" />টি গ্রুপ • <Skeleton className="h-3.5 w-8 inline-block align-middle mx-1" /> জন সদস্য
            </Badge>
          </div>
          <p className="text-xs sm:text-sm text-muted-foreground mt-1 text-pretty leading-relaxed">
            দরবারের সকল গ্রুপের তালিকা ও আনসার প্রশাসন
          </p>
        </div>

        <Button size="sm" disabled>
          <Plus className="size-3.5 mr-1" aria-hidden="true" />
          <span>নতুন গ্রুপ</span>
        </Button>
      </div>

      {/* Streamlined Toolbar Shell: Search & Metric Filter Chips */}
      <div className="shrink-0 flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="লিডার, সহকারী বা ব্যাজ দিয়ে খুঁজুন..."
            disabled
            className="pl-9 pr-8 h-9 text-xs sm:text-sm bg-card"
          />
        </div>
        <div className="flex items-center gap-1.5 flex-wrap">
          <Button variant="secondary" size="sm" disabled className="h-8 text-xs gap-1.5">
            <span>সব</span>
            <span className="text-[10px] tabular-nums font-mono px-1.5 py-0.5 rounded-full bg-muted text-muted-foreground font-semibold">
              <Skeleton className="h-3 w-4 inline-block" />
            </span>
          </Button>
          <Button variant="outline" size="sm" disabled className="h-8 text-xs gap-1.5">
            <span>সহকারী প্রয়োজন</span>
            <span className="text-[10px] tabular-nums font-mono px-1.5 py-0.5 rounded-full bg-muted text-muted-foreground font-semibold">
              <Skeleton className="h-3 w-4 inline-block" />
            </span>
          </Button>
          <Button variant="outline" size="sm" disabled className="h-8 text-xs gap-1.5">
            <span>আনসার নেই</span>
            <span className="text-[10px] tabular-nums font-mono px-1.5 py-0.5 rounded-full bg-muted text-muted-foreground font-semibold">
              <Skeleton className="h-3 w-4 inline-block" />
            </span>
          </Button>
        </div>
      </div>

      {/* Directory Table Card Shell with Real Static Column Headers */}
      <Card className="border border-border shadow-none overflow-hidden flex-1 min-h-[440px] md:min-h-[540px] flex flex-col bg-card">
        <CardContent className="p-0 flex-1 min-h-0 flex flex-col">
          <Table noContainer className="table-fixed min-w-[768px] w-full border-collapse">
            <TableHeader className="sticky top-0 z-20 bg-card">
              <TableRow className="bg-muted/40 hover:bg-muted/40 h-11">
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
              {[1, 2, 3, 4, 5, 6, 7].map((i) => (
                <TableRow key={i} className="h-[52px]">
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
        </CardContent>
      </Card>
    </div>
  );
}

async function GroupsContentLoader({ searchParams }: GroupsPageProps) {
  await connection();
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
    listGroups(),
    canCreate ? listEligibleLeaders(undefined, 30) : Promise.resolve([]),
    canCreate ? countEligibleLeaders() : Promise.resolve(0),
    getCurrentReportEvent(actor),
  ]);

  const totalMembers = allGroups.reduce((acc, g) => acc + g.memberCount, 0);

  return (
    <>
      {/* Header Badges & Actions */}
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
        canEditBadge={canEditBadge}
        departmentBadgePrefix={reportEvent.departmentBadgePrefix}
      />
    </>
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
