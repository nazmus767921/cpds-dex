import { Metadata } from "next";
import { requireAuth } from "@/server/authorization";
import { hasPermission } from "@/domain/authorization";
import { findPeople } from "@/features/people/services/people-service";
import { listDesignations } from "@/features/designations/services/designation-service";
import { getActiveGroupsSummary } from "@/features/groups/services/group-service";
import { PeopleDirectoryClient } from "@/features/people/components/people-directory-client";
import type { PersonItem } from "@/features/people/components/person-panel";
import type { DesignationOption } from "@/features/people/components/person-sheet-form";
import type { PeopleFilterType } from "@/features/people/schemas/people-schemas";

export const metadata: Metadata = {
  title: "সদস্য | CPDS",
  description: "কেন্দ্রীয় সদস্য ডাটাবেজ ও সদস্য তালিকা",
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

  const canCreate = hasPermission(actor.role, "people:create");
  const canEdit = hasPermission(actor.role, "people:update");
  const canArchive = hasPermission(actor.role, "people:archive");

  const [peopleResult, designationsList, activeGroupsList] = await Promise.all([
    findPeople({
      page: 1,
      pageSize: 50,
      filter: filter,
      search: searchQuery || undefined,
      sortBy: "hierarchy",
      sortOrder: "asc",
    }),
    listDesignations(),
    getActiveGroupsSummary(),
  ]);

  const designationOptions: DesignationOption[] = designationsList.map((d) => ({
    id: d.id,
    nameBn: d.nameBn,
    category: d.category,
    badgeTypeLabel: d.badgeTypeLabel,
  }));

  return (
    <div className="space-y-6">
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
        canCreate={canCreate}
        canEdit={canEdit}
        canArchive={canArchive}
        defaultOpenCreate={canCreate && isNewAction}
      />
    </div>
  );
}
