import { Metadata } from "next";
import { requireAuth } from "@/server/authorization";
import { hasPermission } from "@/domain/authorization";
import { listDesignations } from "@/features/designations/services/designation-service";
import {
  DesignationsCatalogueClient,
  type DesignationItem,
} from "@/features/designations/components/designations-catalogue-client";

export const metadata: Metadata = {
  title: "পদবি ক্যাটালগ | CPDS",
  description: "সাংগঠনিক পদবি ও ব্যাজ কালার কনফিগারেশন",
};

export default async function DesignationsPage() {
  const actor = await requireAuth();
  const canManageSettings = hasPermission(actor.role, "settings:manage");

  const list = await listDesignations();

  return (
    <div className="container mx-auto p-4 sm:p-6 lg:p-8">
      <DesignationsCatalogueClient
        initialDesignations={list as DesignationItem[]}
        canManageSettings={canManageSettings}
      />
    </div>
  );
}
