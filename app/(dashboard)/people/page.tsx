import { Metadata } from "next";
import { requireAuth } from "@/server/authorization";
import { hasPermission } from "@/domain/authorization";
import { findPeople } from "@/features/people/services/people-service";
import { listDesignations } from "@/features/designations/services/designation-service";
import { getActiveGroupsSummary } from "@/features/groups/services/group-service";
import { getCurrentReportEvent } from "@/features/reports/services/report-event-service";
import { PeopleDirectoryClient } from "@/features/people/components/people-directory-client";
import type { PersonItem } from "@/features/people/components/person-panel";
import type { DesignationOption } from "@/features/people/components/person-sheet-form";
import type { PeopleFilterType } from "@/features/people/schemas/people-schemas";

export const metadata: Metadata = {
  title: "আনসার | CPDS DEX",
  description: "কেন্দ্রীয় আনসার ডাটাবেজ ও আনসার তালিকা",
};

interface PeoplePageProps {
  searchParams?: Promise<{ [key: string]: string | string[] | undefined }>;
}

export default async function PeoplePage({ searchParams }: PeoplePageProps) {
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

  const canCreate = hasPermission(actor.role, "people:create");
  const canEdit = hasPermission(actor.role, "people:update");
  const canArchive = hasPermission(actor.role, "people:archive");

  const [peopleResult, designationsList, activeGroupsList, eventSettings] = await Promise.all([
    findPeople({
      page,
      pageSize,
      filter: filter,
      search: searchQuery || undefined,
      designationId: rawDesignation === "all" ? undefined : rawDesignation,
      sortBy: "hierarchy",
      sortOrder: "asc",
    }),
    listDesignations(),
    getActiveGroupsSummary(),
    getCurrentReportEvent(),
  ]);

  const designationOptions: DesignationOption[] = designationsList.map((d) => ({
    id: d.id,
    nameBn: d.nameBn,
    category: d.category,
    badgeTypeLabel: d.badgeTypeLabel,
  }));

  return (
    <div className="flex-1 flex flex-col min-h-0 md:h-full">
      <PeopleDirectoryClient
        initialItems={peopleResult.items as PersonItem[]}
        initialTotal={peopleResult.total}
        initialPage={peopleResult.page}
        initialPageSize={peopleResult.pageSize}
        initialTotalPages={peopleResult.totalPages}
        designations={designationOptions}
        activeGroups={activeGroupsList}
        initialFilter={filter}
        initialSearch={searchQuery}
        initialPersonId={personId}
        initialDesignation={rawDesignation}
        canCreate={canCreate}
        canEdit={canEdit}
        canArchive={canArchive}
        departmentPrefix={eventSettings.departmentBadgePrefix}
        defaultOpenCreate={canCreate && isNewAction}
      />
    </div>
  );
}
