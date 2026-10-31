import { getCurrentActor } from "@/server/auth";
import { assertAuthenticatedActor } from "@/server/authorization";
import { hasPermission } from "@/domain/authorization";
import { listImportBatches } from "@/features/imports/services/import-service";
import { ImportHistoryTable } from "@/features/imports/components/import-history-table";

export const metadata = {
  title: "CSV ইম্পোর্ট হিস্টোরি | CPDS",
  description: "CSV ব্যাচ ইম্পোর্ট হিস্টোরি ও স্ট্যাটাস পর্যালোচনা",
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
      <div>
        <h1 className="text-2xl font-bold tracking-tight">সিএসভি ইম্পোর্ট (CSV Import)</h1>
        <p className="text-muted-foreground text-sm">
          একসাথে একাধিক সদস্যের তথ্য বাল্ক আপলোড ও হিস্টোরি ব্যবস্থাপনা
        </p>
      </div>

      <ImportHistoryTable batches={batches} canImport={canImport} />
    </div>
  );
}
