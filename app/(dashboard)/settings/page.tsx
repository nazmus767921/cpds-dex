import { Metadata } from "next";
import { requireAuth, assertPermission } from "@/server/authorization";
import { AdminSubNav } from "@/components/admin/admin-sub-nav";
import { getCurrentReportEvent } from "@/features/reports/services/report-event-service";
import { getPrefixMemberCount } from "@/features/settings/services/batch-prefix-sync-service";
import { SystemSettingsClient } from "@/features/settings/components/system-settings-client";

export const metadata: Metadata = {
  title: "সিস্টেম সেটিংস | CPDS DEX",
  description: "বিভাগীয় ব্যাজ নম্বর ও সাধারণ ইভেন্ট সেটিংস",
};

export default async function SystemSettingsPage() {
  const actor = await requireAuth();
  assertPermission(actor, "settings:manage");

  const settings = await getCurrentReportEvent(actor);
  const count = await getPrefixMemberCount(
    settings.departmentBadgePrefix || "১৬/"
  );

  return (
    <div className="space-y-6">
      <AdminSubNav />
      <SystemSettingsClient
        initialSettings={settings}
        memberCountWithPrefix={count}
      />
    </div>
  );
}
