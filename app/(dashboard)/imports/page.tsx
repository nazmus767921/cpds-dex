import { Suspense } from "react";
import { connection } from "next/server";
import { getCurrentActor } from "@/server/auth";
import { assertAuthenticatedActor } from "@/server/authorization";
import { hasPermission } from "@/domain/authorization";
import { listImportBatches } from "@/features/imports/services/import-service";
import { ImportHistoryTable } from "@/features/imports/components/import-history-table";
import { AdminSubNav } from "@/components/admin/admin-sub-nav";
import { getServerTranslation } from "@/lib/i18n/server";
import { Skeleton } from "@/components/ui/skeleton";
import { Card, CardContent } from "@/components/ui/card";

export const metadata = {
  title: "ইম্পোর্ট হিস্টরি | CPDS DEX",
  description: "ফাইল ও ডেটা ইম্পোর্ট হিস্টরি এবং অবস্থা পর্যালোচনা",
};

function ImportHistorySkeleton() {
  return (
    <div className="space-y-6" aria-busy="true" aria-label="ইম্পোর্ট হিস্টরি লোড হচ্ছে">
      <div className="space-y-2">
        <Skeleton className="h-7 w-64" />
        <Skeleton className="h-4 w-96" />
      </div>
      <Card className="bg-card border-border shadow-none">
        <CardContent className="p-0 overflow-hidden">
          <div className="h-10 border-b border-border bg-muted/40 flex items-center px-4 gap-4">
            <Skeleton className="h-4 w-28" />
            <Skeleton className="h-4 w-36" />
            <Skeleton className="h-4 w-20" />
            <Skeleton className="h-4 w-16" />
          </div>
          <div className="divide-y divide-border">
            {[1, 2, 3, 4, 5].map((i) => (
              <div key={i} className="h-14 flex items-center px-4 gap-4">
                <Skeleton className="h-4 w-32" />
                <Skeleton className="h-4 w-40" />
                <Skeleton className="h-4 w-24" />
                <Skeleton className="h-4 w-20" />
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

async function ImportHistoryLoader() {
  await connection();
  const [{ t }, actor, { batches }] = await Promise.all([
    getServerTranslation(),
    getCurrentActor(),
    listImportBatches({ pageSize: 50 }),
  ]);

  const verifiedActor = assertAuthenticatedActor(actor);
  const canImport = hasPermission(verifiedActor.role, "imports:manage");

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-foreground">
          {t.imports.historyPageTitle}
        </h1>
        <p className="text-muted-foreground text-xs sm:text-sm mt-1">
          {t.imports.historyPageDesc}
        </p>
      </div>

      <ImportHistoryTable batches={batches} canImport={canImport} />
    </div>
  );
}

export default function ImportsPage() {
  return (
    <div className="space-y-6">
      <AdminSubNav />
      <Suspense fallback={<ImportHistorySkeleton />}>
        <ImportHistoryLoader />
      </Suspense>
    </div>
  );
}
