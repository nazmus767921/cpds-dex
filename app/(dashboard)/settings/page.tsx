import { Suspense } from "react";
import { Metadata } from "next";
import { connection } from "next/server";
import { requireAuth, assertPermission } from "@/server/authorization";
import { AdminSubNav } from "@/components/admin/admin-sub-nav";
import { getCurrentReportEvent } from "@/features/reports/services/report-event-service";
import { getPrefixMemberCount } from "@/features/settings/services/batch-prefix-sync-service";
import { SystemSettingsClient } from "@/features/settings/components/system-settings-client";
import { Skeleton } from "@/components/ui/skeleton";
import { Card, CardContent } from "@/components/ui/card";

export const metadata: Metadata = {
  title: "সিস্টেম সেটিংস | CPDS DEX",
  description: "বিভাগীয় ব্যাজ নম্বর ও সাধারণ ইভেন্ট সেটিংস",
};

function SystemSettingsSkeleton() {
  return (
    <div className="space-y-6" aria-busy="true" aria-label="সেটিংস লোড হচ্ছে">
      <Card className="bg-card border-border shadow-none">
        <CardContent className="p-6 space-y-6">
          <div className="space-y-2">
            <Skeleton className="h-6 w-48" />
            <Skeleton className="h-4 w-72" />
          </div>
          <div className="space-y-4 pt-4 border-t border-border">
            <Skeleton className="h-10 w-full max-w-md" />
            <Skeleton className="h-10 w-full max-w-md" />
            <Skeleton className="h-9 w-32" />
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

async function SystemSettingsLoader() {
  await connection();
  const actor = await requireAuth();
  assertPermission(actor, "settings:manage");

  const settings = await getCurrentReportEvent(actor);
  const count = await getPrefixMemberCount(
    settings.departmentBadgePrefix || "১৬/"
  );

  return (
    <SystemSettingsClient
      initialSettings={settings}
      memberCountWithPrefix={count}
    />
  );
}

export default function SystemSettingsPage() {
  return (
    <div className="space-y-3">
      <AdminSubNav />
      <Suspense fallback={<SystemSettingsSkeleton />}>
        <SystemSettingsLoader />
      </Suspense>
    </div>
  );
}
