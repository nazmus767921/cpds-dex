import { Suspense } from "react";
import { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { requireAuth } from "@/server/authorization";
import { hasPermission } from "@/domain/authorization";
import { findPeople, getPeopleFilterCounts } from "@/features/people/services/people-service";
import { listDesignationsWithHolders } from "@/features/designations/services/designation-service";
import { getActiveGroupsSummary } from "@/features/groups/services/group-service";
import { getCurrentReportEvent } from "@/features/reports/services/report-event-service";
import { PeopleDirectoryClient } from "@/features/people/components/people-directory-client";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { FileSpreadsheet, Plus, Search } from "lucide-react";
import type { PersonItem } from "@/features/people/components/person-panel";
import type { DesignationOption } from "@/features/people/components/person-sheet-form";
import {
  parseMissingFieldsParam,
  type PeopleFilterType,
  type PeoplePhoneFilterType,
  type PeopleSortByType,
  type PeopleSortOrderType,
} from "@/features/people/schemas/people-schemas";

export const metadata: Metadata = {
  title: "আনসার | CPDS DEX",
  description: "কেন্দ্রীয় আনসার ডাটাবেজ ও আনসার তালিকা",
};

interface PeoplePageProps {
  searchParams?: Promise<{ [key: string]: string | string[] | undefined }>;
}

export default function PeoplePage({ searchParams }: PeoplePageProps) {
  return (
    <div className="flex-1 flex flex-col min-h-0 md:h-full">
      <Suspense fallback={<PeopleDirectoryShellSkeleton />}>
        <PeopleDirectoryLoader searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

function PeopleDirectoryShellSkeleton() {
  return (
    <div className="flex-1 flex flex-col min-h-0 md:h-full gap-2 sm:gap-2.5 relative">
      {/* Header with Title, Actions (Matches live header) */}
      <div className="shrink-0 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-3">
            <h1 className="text-xl sm:text-2xl font-semibold text-foreground text-balance">
              আনসার
            </h1>
            <Skeleton className="h-5 w-20 rounded-md" />
          </div>
          <p className="mt-1 text-xs sm:text-sm text-muted-foreground text-pretty leading-relaxed">
            এখানে আনসার খুঁজুন, নতুন আনসার নিবন্ধন করুন ও গ্রুপে বণ্টন করুন।
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            className="gap-1.5 text-xs sm:text-sm"
            render={<Link href="/imports/new" />}
            nativeButton={false}
          >
            <FileSpreadsheet className="h-4 w-4" />
            ফাইল থেকে আনুন
          </Button>

          <Button className="gap-1.5 text-xs sm:text-sm">
            <Plus className="h-4 w-4" />
            নতুন আনসার
          </Button>
        </div>
      </div>

      {/* Filter and Search Bar Placeholder */}
      <div className="shrink-0 space-y-2">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative flex-1 sm:max-w-xs">
            <div className="h-9 w-full rounded-md border border-input bg-background/50 flex items-center px-3 text-muted-foreground text-sm">
              <Search className="size-4 shrink-0 mr-2 text-muted-foreground/60" />
              <span>নাম, ব্যাজ বা কোড খুঁজুন...</span>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Skeleton className="h-9 w-36 rounded-md" />
            <Skeleton className="h-9 w-24 rounded-md" />
          </div>
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto py-1">
          <Skeleton className="h-7 w-20 rounded-md" />
          <Skeleton className="h-7 w-28 rounded-md" />
          <Skeleton className="h-7 w-24 rounded-md" />
          <Skeleton className="h-7 w-24 rounded-md" />
        </div>
      </div>

      {/* Table Frame & Rows Skeleton */}
      <div className="flex-1 min-h-[300px] border border-border rounded-lg bg-card/60 flex flex-col overflow-hidden">
        <div className="h-10 border-b border-border bg-muted/40 px-4 flex items-center gap-4 text-xs font-medium text-muted-foreground">
          <div className="w-10">ক্রমিক</div>
          <div className="w-20">ব্যাজ নং</div>
          <div className="w-36">নাম</div>
          <div className="w-28">পদবি</div>
          <div className="w-28">গ্রুপ</div>
          <div className="w-28">মোবাইল</div>
          <div className="ml-auto w-16 text-right">পদক্ষেপ</div>
        </div>
        <div className="divide-y divide-border/60 p-2 space-y-2">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="flex items-center gap-4 px-2 py-2">
              <Skeleton className="h-4 w-8" />
              <Skeleton className="h-6 w-16 rounded-full" />
              <Skeleton className="h-4 w-32" />
              <Skeleton className="h-4 w-24" />
              <Skeleton className="h-4 w-24" />
              <Skeleton className="h-4 w-28" />
              <Skeleton className="h-6 w-12 ml-auto" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

async function PeopleDirectoryLoader({ searchParams }: PeoplePageProps) {
  await connection();
  const actor = await requireAuth();

  const resolvedSearchParams = searchParams ? await searchParams : {};
  const isNewAction = resolvedSearchParams.action === "new";

  const rawFilter =
    typeof resolvedSearchParams.filter === "string"
      ? resolvedSearchParams.filter
      : "all";
  const validFilters: PeopleFilterType[] = [
    "all",
    "unassigned",
    "no-badge",
    "duplicate-badge",
    "archived",
  ];
  const filter: PeopleFilterType = validFilters.includes(
    rawFilter as PeopleFilterType
  )
    ? (rawFilter as PeopleFilterType)
    : "all";

  const searchQuery =
    typeof resolvedSearchParams.q === "string" ? resolvedSearchParams.q : "";
  const personId =
    typeof resolvedSearchParams.person === "string"
      ? resolvedSearchParams.person
      : undefined;

  const rawPage =
    typeof resolvedSearchParams.page === "string"
      ? parseInt(resolvedSearchParams.page, 10)
      : 1;
  const page = Number.isInteger(rawPage) && rawPage > 0 ? rawPage : 1;

  const rawPageSize =
    typeof resolvedSearchParams.pageSize === "string"
      ? parseInt(resolvedSearchParams.pageSize, 10)
      : 5000;
  const validPageSizes = [25, 50, 100, 200, 5000];
  const pageSize = validPageSizes.includes(rawPageSize) ? rawPageSize : 5000;

  const rawDesignation =
    typeof resolvedSearchParams.designation === "string"
      ? resolvedSearchParams.designation
      : "all";

  const rawGroup =
    typeof resolvedSearchParams.group === "string"
      ? resolvedSearchParams.group
      : "all";

  const rawPhone =
    typeof resolvedSearchParams.phone === "string"
      ? resolvedSearchParams.phone
      : "all";
  const validPhoneFilters: PeoplePhoneFilterType[] = ["all", "with-phone", "no-phone"];
  const phoneFilter: PeoplePhoneFilterType = validPhoneFilters.includes(
    rawPhone as PeoplePhoneFilterType
  )
    ? (rawPhone as PeoplePhoneFilterType)
    : "all";

  const missingFilter = parseMissingFieldsParam(resolvedSearchParams.missing);

  const rawSort =
    typeof resolvedSearchParams.sort === "string"
      ? resolvedSearchParams.sort
      : "hierarchy";
  const validSorts: PeopleSortByType[] = ["hierarchy", "badge", "name", "created_at"];
  const sortBy: PeopleSortByType = validSorts.includes(rawSort as PeopleSortByType)
    ? (rawSort as PeopleSortByType)
    : "hierarchy";

  const rawOrder =
    typeof resolvedSearchParams.order === "string"
      ? resolvedSearchParams.order
      : "asc";
  const sortOrder: PeopleSortOrderType = rawOrder === "desc" ? "desc" : "asc";

  const canCreate = hasPermission(actor.role, "people:create");
  const canEdit = hasPermission(actor.role, "people:update");
  const canArchive = hasPermission(actor.role, "people:archive");

  const [peopleResult, filterCounts, designationsList, activeGroupsList, eventSettings] = await Promise.all([
    findPeople({
      page,
      pageSize,
      filter: filter,
      search: searchQuery || undefined,
      designationId: rawDesignation === "all" ? undefined : rawDesignation,
      groupId: rawGroup === "all" ? undefined : rawGroup,
      phoneFilter,
      missing: missingFilter,
      sortBy,
      sortOrder,
    }),
    getPeopleFilterCounts(),
    listDesignationsWithHolders(),
    getActiveGroupsSummary(),
    getCurrentReportEvent(),
  ]);

  const designationOptions: DesignationOption[] = designationsList;

  return (
    <PeopleDirectoryClient
      initialItems={peopleResult.items as PersonItem[]}
      initialTotal={peopleResult.total}
      initialPage={peopleResult.page}
      initialPageSize={peopleResult.pageSize}
      initialTotalPages={peopleResult.totalPages}
      initialFilterCounts={filterCounts}
      designations={designationOptions}
      activeGroups={activeGroupsList}
      initialFilter={filter}
      initialSearch={searchQuery}
      initialPersonId={personId}
      initialDesignation={rawDesignation}
      initialGroup={rawGroup}
      initialPhoneFilter={phoneFilter}
      initialMissingFilter={missingFilter}
      initialSortBy={sortBy}
      initialSortOrder={sortOrder}
      canCreate={canCreate}
      canEdit={canEdit}
      canArchive={canArchive}
      departmentPrefix={eventSettings.departmentBadgePrefix}
      defaultOpenCreate={canCreate && isNewAction}
    />
  );
}
