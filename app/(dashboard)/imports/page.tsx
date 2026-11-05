import { getCurrentActor } from "@/server/auth";
import { assertAuthenticatedActor } from "@/server/authorization";
import { hasPermission } from "@/domain/authorization";
import { listImportBatches } from "@/features/imports/services/import-service";
import { ImportHistoryTable } from "@/features/imports/components/import-history-table";
import { AdminSubNav } from "@/components/admin/admin-sub-nav";

export const metadata = {
  title: "ইম্পোর্ট হিস্টরি | CPDS DEX",
  description: "ফাইল ও ডেটা ইম্পোর্ট হিস্টরি এবং অবস্থা পর্যালোচনা",
};

export default async function ImportsPage() {
  const actor = await getCurrentActor();
  const verifiedActor = assertAuthenticatedActor(actor);

  const canImport = hasPermission(verifiedActor.role, "imports:manage");

  const { batches } = await listImportBatches({
    pageSize: 50,
  });

  return (
    <div className="space-y-6">
      <AdminSubNav />

      <div>
        <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-foreground">
          ইম্পোর্ট হিস্টরি
        </h1>
        <p className="text-muted-foreground text-xs sm:text-sm mt-1">
          পূর্বে আপলোডকৃত ফাইল ও আনসার তালিকা ইম্পোর্ট হিস্টরি পর্যালোচনা।
        </p>
      </div>

      <ImportHistoryTable batches={batches} canImport={canImport} />
    </div>
  );
}
