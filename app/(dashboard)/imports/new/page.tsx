import { getCurrentActor } from "@/server/auth";
import { assertAuthenticatedActor, assertPermission } from "@/server/authorization";
import { ImportWizard } from "@/features/imports/components/import-wizard";
import { getServerTranslation } from "@/lib/i18n/server";

export const metadata = {
  title: "ফাইল থেকে তালিকা আনুন | CPDS DEX",
  description: "ফাইল থেকে নতুন আনসারদের তথ্য একবারে যুক্ত করুন",
};

export default async function NewImportPage() {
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
