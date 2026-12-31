import { Suspense } from "react";
import { Metadata } from "next";
import { connection } from "next/server";
import { requireAuth } from "@/server/authorization";
import { hasPermission } from "@/domain/authorization";
import { listDesignations } from "@/features/designations/services/designation-service";
import {
  DesignationsCatalogueClient,
  type DesignationItem,
} from "@/features/designations/components/designations-catalogue-client";
import { AdminSubNav } from "@/components/admin/admin-sub-nav";
import { Skeleton } from "@/components/ui/skeleton";
import { Card, CardContent } from "@/components/ui/card";

export const metadata: Metadata = {
  title: "পদবি ক্যাটালগ | CPDS DEX",
  description: "সাংগঠনিক পদবি ও ব্যাজের রঙ ব্যবস্থাপনা",
};

function DesignationsSkeleton() {
  return (
    <div className="space-y-4" aria-busy="true" aria-label="পদবি ক্যাটালগ লোড হচ্ছে">
      <Card className="bg-card border-border shadow-none">
        <CardContent className="p-6 space-y-4">
          <div className="flex items-center justify-between">
            <Skeleton className="h-6 w-36" />
            <Skeleton className="h-9 w-28" />
          </div>
          <div className="space-y-2 pt-2">
            {[1, 2, 3, 4, 5].map((i) => (
              <Skeleton key={i} className="h-12 w-full rounded" />
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

async function DesignationsLoader() {
  await connection();
  const actor = await requireAuth();
  const canManageSettings = hasPermission(actor.role, "settings:manage");
  const list = await listDesignations();

  return (
    <DesignationsCatalogueClient
      initialDesignations={list as DesignationItem[]}
      canManageSettings={canManageSettings}
    />
  );
}

export default function DesignationsPage() {
  return (
    <div className="space-y-3">
      <AdminSubNav />
      <Suspense fallback={<DesignationsSkeleton />}>
        <DesignationsLoader />
      </Suspense>
    </div>
  );
}
