import { Suspense } from "react";
import { getCurrentActor } from "@/server/auth";
import { assertAuthenticatedActor, assertPermission } from "@/server/authorization";
import { ImportWizard } from "@/features/imports/components/import-wizard";
import { getServerTranslation } from "@/lib/i18n/server";

export async function generateMetadata() {
  const { t } = await getServerTranslation();
  return {
    title: `${t("imports.newImportTitle", "ফাইল থেকে তালিকা আনুন")} | CPDS DEX`,
    description: t(
      "imports.newImportDescription",
      "নমুনা ফরম্যাট অনুযায়ী ফাইল আপলোড করে আনসার তথ্য সহজে ডাটাবেজে যুক্ত করুন।"
    ),
  };
}

function NewImportFallback() {
  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <div className="h-7 w-56 rounded-md bg-muted animate-pulse" />
        <div className="h-4 w-96 rounded-md bg-muted animate-pulse" />
      </div>
      <div className="h-64 w-full rounded-lg border border-border bg-muted/40 animate-pulse" />
    </div>
  );
}

async function NewImportContent() {
  const [actor, { t }] = await Promise.all([
    getCurrentActor(),
    getServerTranslation(),
  ]);
  const verifiedActor = assertAuthenticatedActor(actor);
  assertPermission(verifiedActor, "imports:manage");

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl sm:text-2xl font-semibold text-foreground">
          {t("imports.newImportTitle", "ফাইল থেকে তালিকা আনুন")}
        </h1>
        <p className="text-muted-foreground text-xs sm:text-sm mt-1">
          {t(
            "imports.newImportDescription",
            "নমুনা ফরম্যাট অনুযায়ী ফাইল আপলোড করে আনসার তথ্য সহজে ডাটাবেজে যুক্ত করুন।"
          )}
        </p>
      </div>

      <ImportWizard />
    </div>
  );
}

export default function NewImportPage() {
  return (
    <Suspense fallback={<NewImportFallback />}>
      <NewImportContent />
    </Suspense>
  );
}
