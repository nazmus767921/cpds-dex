import { Suspense } from "react";
import { Metadata } from "next";
import { requireAuth, assertPermission } from "@/server/authorization";
import {
  getCachedCurrentReportEvent,
  getCachedPrefixMemberCount,
} from "@/server/cache/queries";
import { SystemSettingsClient } from "@/features/settings/components/system-settings-client";
import { Skeleton } from "@/components/ui/skeleton";
import { Card, CardContent, CardHeader } from "@/components/ui/card";

export const metadata: Metadata = {
  title: "সিস্টেম সেটিংস | CPDS DEX",
  description: "বিভাগীয় ব্যাজ নম্বর ও সাধারণ ইভেন্ট সেটিংস",
};

function SystemSettingsSkeleton() {
  return (
    <div className="space-y-3 pb-8" aria-busy="true" aria-label="সেটিংস লোড হচ্ছে">
      {/* Unified Command Sheet Header matching SystemSettingsClient */}
      <div className="command-sheet">
        <div className="command-sheet-header">
          <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-0.5 min-w-0">
            <h1 className="text-base sm:text-[17px] font-semibold text-foreground leading-snug">
              সিস্টেম সেটিংস
            </h1>
            <span className="text-xs text-muted-foreground">
              · বিভাগীয় ব্যাজ নম্বর ও সাধারণ ইভেন্ট সেটিংস
            </span>
          </div>
        </div>
      </div>

      {/* Language Preference Card Skeleton */}
      <Card className="shadow-none">
        <CardHeader className="border-b border-border/60 py-3 px-4 space-y-1.5">
          <Skeleton className="h-4 w-32 rounded-sm" />
          <Skeleton className="h-3.5 w-64 rounded-sm" />
        </CardHeader>
        <CardContent className="p-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-w-md">
            <Skeleton className="h-16 w-full rounded-md" />
            <Skeleton className="h-16 w-full rounded-md" />
          </div>
        </CardContent>
      </Card>

      {/* Event & Badge Prefix Card Skeleton */}
      <Card className="shadow-none">
        <CardHeader className="border-b border-border/60 py-3 px-4 space-y-1.5">
          <Skeleton className="h-4 w-44 rounded-sm" />
          <Skeleton className="h-3.5 w-72 rounded-sm" />
        </CardHeader>
        <CardContent className="p-4 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Skeleton className="h-10 w-full rounded-md" />
            <Skeleton className="h-10 w-full rounded-md" />
            <Skeleton className="h-10 w-full rounded-md" />
            <Skeleton className="h-10 w-full rounded-md" />
          </div>
          <Skeleton className="h-9 w-36 rounded-md" />
        </CardContent>
      </Card>
    </div>
  );
}

async function SystemSettingsLoader() {
  const actor = await requireAuth();
  assertPermission(actor, "settings:manage");

  const settings = await getCachedCurrentReportEvent(actor);
  const count = await getCachedPrefixMemberCount(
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
    <Suspense fallback={<SystemSettingsSkeleton />}>
      <SystemSettingsLoader />
    </Suspense>
  );
}
