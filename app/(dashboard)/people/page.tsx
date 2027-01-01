import { Suspense } from "react";
import { Metadata } from "next";
import Link from "next/link";
import { requireAuth } from "@/server/authorization";
import { hasPermission } from "@/domain/authorization";
import {
  getCachedPeoplePage,
  getCachedPeopleFilterCounts,
  getCachedDesignationsWithHolders,
  getCachedActiveGroupsSummary,
  getCachedCurrentReportEvent,
} from "@/server/cache/queries";
import {
  DownloadIcon,
  SpreadsheetIcon,
  AddIcon,
  SearchIcon,
} from "@/lib/icons";
import { PeopleDirectoryClient } from "@/features/people/components/people-directory-client";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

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
    <div
      className="flex-1 flex flex-col min-h-0 md:h-full relative"
      aria-busy="true"
      aria-label="আনসার তালিকা লোড হচ্ছে"
    >
      {/* Unified Fused Command Sheet matching PeopleDirectoryClient */}
      <div className="command-sheet flex-1 min-h-0 flex flex-col relative">
        {/* Strip 1: Header with Title, Count & Actions */}
        <div className="command-sheet-header shrink-0">
          <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-0.5 min-w-0">
            <h1 className="text-base sm:text-[17px] font-semibold text-foreground leading-snug">
              আনসার
            </h1>
            <Badge variant="secondary" className="font-mono tabular-nums">
              মোট <Skeleton className="h-3.5 w-8 inline-block align-middle mx-1" /> জন
            </Badge>
            <span className="hidden lg:inline text-xs text-muted-foreground">
              · খুঁজুন, নিবন্ধন করুন ও গ্রুপে বণ্টন করুন
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <Button variant="outline" size="sm" disabled>
              <DownloadIcon className="size-3.5 text-muted-foreground" />
              এক্সপোর্ট CSV
            </Button>

            <Button
              variant="outline"
              size="sm"
              render={<Link href="/imports/new" />}
              nativeButton={false}
            >
              <SpreadsheetIcon className="size-3.5 text-muted-foreground" />
              ফাইল থেকে আনুন
            </Button>

            <Button size="sm" disabled>
              <AddIcon className="size-3.5" />
              নতুন আনসার
            </Button>
          </div>
        </div>

        {/* Strip 2: Fused SearchIcon & Quick Filter Toolbar */}
        <div className="command-sheet-toolbar shrink-0">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between w-full">
            <div className="relative flex-1 sm:max-w-xs">
              <div className="h-8 w-full rounded-md border border-input bg-card flex items-center px-2.5 text-muted-foreground text-xs sm:text-sm">
                <SearchIcon className="size-3.5 shrink-0 mr-2 text-muted-foreground/60" />
                <span className="truncate">নাম, আনসার আইডি, মোবাইল, ব্যাজ...</span>
              </div>
            </div>
            <div className="flex items-center gap-1.5 flex-wrap">
              <Skeleton className="h-8 w-20 rounded-md" />
              <Skeleton className="h-8 w-24 rounded-md" />
              <Skeleton className="h-8 w-24 rounded-md" />
              <Skeleton className="h-8 w-24 rounded-md" />
            </div>
          </div>
        </div>

        {/* Strip 3: Hairline Table Frame & Rows */}
        <div className="flex-1 min-h-[300px] flex flex-col overflow-hidden bg-card">
          <div className="h-10 border-b border-border bg-muted/40 px-3 flex items-center gap-4 text-xs font-medium text-muted-foreground">
            <div className="w-8">ক্র.</div>
            <div className="w-20">ব্যাজ নং</div>
            <div className="w-40">নাম</div>
            <div className="w-28">পদবি</div>
            <div className="w-28">গ্রুপ</div>
            <div className="w-28">মোবাইল</div>
            <div className="ml-auto w-14 text-right">পদক্ষেপ</div>
          </div>
          <div className="divide-y divide-border/60">
            {Array.from({ length: 10 }).map((_, i) => (
              <div key={i} className="h-[46px] flex items-center gap-4 px-3">
                <Skeleton className="h-3.5 w-6 rounded-sm" />
                <Skeleton className="h-5 w-16 rounded-sm" />
                <Skeleton className="h-4 w-36 rounded-sm" />
                <Skeleton className="h-4 w-24 rounded-sm" />
                <Skeleton className="h-4 w-24 rounded-sm" />
                <Skeleton className="h-4 w-24 rounded-sm" />
                <Skeleton className="h-6 w-10 ml-auto rounded-sm" />
              </div>
            ))}
          </div>
        </div>

        {/* Strip 4: Docked Footer */}
        <div className="command-sheet-footer shrink-0 flex items-center justify-between gap-2">
          <Skeleton className="h-4 w-36 rounded-sm" />
          <Skeleton className="h-7 w-40 rounded-md" />
        </div>
      </div>
    </div>
  );
}

async function PeopleDirectoryLoader({ searchParams }: PeoplePageProps) {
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
    getCachedPeoplePage({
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
    getCachedPeopleFilterCounts(),
    getCachedDesignationsWithHolders(),
    getCachedActiveGroupsSummary(),
    getCachedCurrentReportEvent(),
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
