import { Metadata } from "next";
import { requireAuth } from "@/server/authorization";
import { hasPermission } from "@/domain/authorization";
import { findPeople } from "@/features/people/services/people-service";
import { listDesignations } from "@/features/designations/services/designation-service";
import { PeopleDirectoryClient } from "@/features/people/components/people-directory-client";
import type { PersonItem } from "@/features/people/components/person-details-dialog";
import type { DesignationOption } from "@/features/people/components/person-sheet-form";

export const metadata: Metadata = {
  title: "ব্যক্তি তালিকা | CPDS",
  description: "কেন্দ্রীয় ব্যক্তি ডাটাবেজ ও সদস্য তালিকা",
};

interface PeoplePageProps {
  searchParams?: Promise<{ [key: string]: string | string[] | undefined }>;
}

export default async function PeoplePage({ searchParams }: PeoplePageProps) {
  const actor = await requireAuth();

  const resolvedSearchParams = searchParams ? await searchParams : {};
  const isNewAction = resolvedSearchParams.action === "new";

  const canCreate = hasPermission(actor.role, "people:create");
  const canEdit = hasPermission(actor.role, "people:update");
  const canArchive = hasPermission(actor.role, "people:archive");

  const [peopleResult, designationsList] = await Promise.all([
    findPeople({ page: 1, pageSize: 50, status: "active", sortBy: "hierarchy", sortOrder: "asc" }),
    listDesignations(),
  ]);

  const designationOptions: DesignationOption[] = designationsList.map((d) => ({
    id: d.id,
    nameBn: d.nameBn,
    category: d.category,
    badgeTypeLabel: d.badgeTypeLabel,
  }));

  return (
    <div className="container mx-auto p-4 sm:p-6 lg:p-8">
      <PeopleDirectoryClient
        initialItems={peopleResult.items as PersonItem[]}
        initialTotal={peopleResult.total}
        initialPage={peopleResult.page}
        initialPageSize={peopleResult.pageSize}
        initialTotalPages={peopleResult.totalPages}
        designations={designationOptions}
        canCreate={canCreate}
        canEdit={canEdit}
        canArchive={canArchive}
        defaultOpenCreate={canCreate && isNewAction}
      />
    </div>
  );
}
