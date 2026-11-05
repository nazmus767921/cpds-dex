import { getCurrentActor } from "@/server/auth";
import { assertAuthenticatedActor, assertPermission } from "@/server/authorization";
import { ImportWizard } from "@/features/imports/components/import-wizard";

export const metadata = {
  title: "ফাইল থেকে তালিকা আনুন | CPDS DEX",
  description: "ফাইল থেকে নতুন আনসারদের তথ্য একবারে যুক্ত করুন",
};

export default async function NewImportPage() {
  const actor = await getCurrentActor();
  const verifiedActor = assertAuthenticatedActor(actor);
  assertPermission(verifiedActor, "imports:manage");

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-foreground">
          ফাইল থেকে তালিকা আনুন
        </h1>
        <p className="text-muted-foreground text-xs sm:text-sm mt-1">
          নমুনা ফরম্যাট অনুযায়ী ফাইল আপলোড করে আনসার তথ্য সহজে ডাটাবেজে যুক্ত করুন।
        </p>
      </div>

      <ImportWizard />
    </div>
  );
}
