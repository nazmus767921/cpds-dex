import { Metadata } from "next";
import { requireAuth } from "@/server/authorization";
import { hasPermission } from "@/domain/authorization";
import { listDesignations } from "@/features/designations/services/designation-service";
import {
  DesignationsCatalogueClient,
  type DesignationItem,
} from "@/features/designations/components/designations-catalogue-client";
import { AdminSubNav } from "@/components/admin/admin-sub-nav";

export const metadata: Metadata = {
  title: "পদবি ক্যাটালগ | CPDS DEX",
  description: "সাংগঠনিক পদবি ও ব্যাজের রঙ ব্যবস্থাপনা",
};

export default async function DesignationsPage() {
  const actor = await requireAuth();
  const canManageSettings = hasPermission(actor.role, "settings:manage");

  const list = await listDesignations();

  return (
    <div className="space-y-6">
      <AdminSubNav />
      <DesignationsCatalogueClient
        initialDesignations={list as DesignationItem[]}
        canManageSettings={canManageSettings}
      />
    </div>
  );
}
