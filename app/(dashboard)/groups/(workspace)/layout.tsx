import { ReactNode, Suspense } from "react";
import { connection } from "next/server";
import { listGroups } from "@/features/groups/services/group-service";
import { GroupLeadersSidebar } from "@/features/groups/components/group-leaders-nav";
import { Skeleton } from "@/components/ui/skeleton";

export function GroupLeadersSidebarSkeleton() {
  return (
    <aside
      aria-busy="true"
      aria-label="গ্রুপ তালিকা লোড হচ্ছে"
      className="w-full lg:w-72 shrink-0 border border-border bg-card rounded-lg p-3 space-y-3 lg:h-full"
    >
      <div className="flex items-center justify-between px-1">
        <Skeleton className="h-4 w-24" />
        <Skeleton className="h-4 w-12" />
      </div>
      <Skeleton className="h-8 w-full rounded-md" />
      <div className="space-y-1.5 pt-1">
        {[1, 2, 3, 4, 5, 6].map((i) => (
          <div key={i} className="p-2 border border-border/50 rounded-md space-y-1.5">
            <div className="flex items-center justify-between">
              <Skeleton className="h-4 w-28" />
              <Skeleton className="h-3 w-8" />
            </div>
            <Skeleton className="h-3 w-20" />
          </div>
        ))}
      </div>
    </aside>
  );
}

export async function GroupLeadersSidebarLoader() {
  await connection();
  const allGroups = await listGroups();
  return (
    <GroupLeadersSidebar
      groups={allGroups}
      className="lg:h-full lg:max-h-full"
    />
  );
}

export default function GroupsWorkspaceLayout({
  children,
}: {
  children: ReactNode;
}) {
  return (
    <div className="flex flex-col lg:flex-row items-stretch gap-4 flex-1 min-h-0">
      {/* Desktop Sticky Left Navigation Sidebar - PERSISTENT across all group page transitions */}
      <Suspense fallback={<GroupLeadersSidebarSkeleton />}>
        <GroupLeadersSidebarLoader />
      </Suspense>

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 w-full flex flex-col min-h-0">
        {children}
      </div>
    </div>
  );
}
