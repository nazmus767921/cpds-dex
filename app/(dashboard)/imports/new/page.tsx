import { Suspense } from "react";
import { connection } from "next/server";
import { getCurrentActor } from "@/server/auth";
import { assertAuthenticatedActor, assertPermission } from "@/server/authorization";
import { ImportWizard } from "@/features/imports/components/import-wizard";
import { getServerTranslation } from "@/lib/i18n/server";
import { Skeleton } from "@/components/ui/skeleton";
import { Card, CardContent } from "@/components/ui/card";

export const metadata = {
  title: "ফাইল থেকে তালিকা আনুন | CPDS DEX",
  description: "ফাইল থেকে নতুন আনসারদের তথ্য একবারে যুক্ত করুন",
};

function NewImportSkeleton() {
  return (
    <div className="space-y-6" aria-busy="true" aria-label="ইম্পোর্ট উইজার্ড লোড হচ্ছে">
      <div className="space-y-2">
        <Skeleton className="h-7 w-64" />
        <Skeleton className="h-4 w-96" />
      </div>
      <Card className="bg-card border-border shadow-none">
        <CardContent className="p-8 space-y-6">
          <Skeleton className="h-10 w-full max-w-sm" />
          <Skeleton className="h-48 w-full border-2 border-dashed rounded-lg" />
        </CardContent>
      </Card>
    </div>
  );
}

async function NewImportLoader() {
  await connection();
  const actor = await getCurrentActor();
  const verifiedActor = assertAuthenticatedActor(actor);
  assertPermission(verifiedActor, "imports:manage");
  const { t } = await getServerTranslation();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-foreground">
          {t.imports.newImportTitle}
        </h1>
        <p className="text-muted-foreground text-xs sm:text-sm mt-1">
          {t.imports.newImportDescription}
        </p>
      </div>

      <ImportWizard />
    </div>
  );
}

export default function NewImportPage() {
  return (
    <Suspense fallback={<NewImportSkeleton />}>
      <NewImportLoader />
    </Suspense>
  );
}
