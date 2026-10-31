import { getCurrentActor } from "@/server/auth";
import { assertAuthenticatedActor, assertPermission } from "@/server/authorization";
import { ImportWizard } from "@/features/imports/components/import-wizard";

export const metadata = {
  title: "নতুন CSV ইম্পোর্ট | CPDS",
  description: "CSV ফাইল থেকে নতুন সদস্যদের তথ্য বাল্ক ইম্পোর্ট করুন",
};

export default async function NewImportPage() {
  const actor = await getCurrentActor();
  const verifiedActor = assertAuthenticatedActor(actor);
  assertPermission(verifiedActor, "imports:manage");

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">নতুন সদস্য তালিকা ইম্পোর্ট</h1>
        <p className="text-muted-foreground text-sm">
          নমুনা ফরম্যাট অনুযায়ী CSV ফাইল আপলোড করে স্বয়ংক্রিয়ভাবে সদস্য তথ্য ডাটাবেজে যুক্ত করুন
        </p>
      </div>

      <ImportWizard />
    </div>
  );
}
