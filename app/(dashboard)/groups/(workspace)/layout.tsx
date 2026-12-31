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
      className="hidden lg:flex flex-col w-56 xl:w-64 shrink-0 border-r border-border bg-muted/25 p-3 space-y-2.5 lg:h-full"
    >
      <div className="flex items-center justify-between px-0.5">
        <Skeleton className="h-4 w-24" />
        <Skeleton className="h-4 w-10" />
      </div>
      <Skeleton className="h-8 w-full rounded-md" />
      <div className="space-y-1 pt-1">
        {[1, 2, 3, 4, 5, 6, 7].map((i) => (
          <div key={i} className="h-8 px-2 rounded-md flex items-center gap-2">
            <Skeleton className="h-5 w-7 rounded-sm shrink-0" />
            <Skeleton className="h-3.5 flex-1" />
            <Skeleton className="h-3 w-5 shrink-0" />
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
    <div className="flex flex-col lg:flex-row items-stretch flex-1 min-h-0 rounded-xl border border-border bg-card overflow-hidden">
      {/* Persistent Flush Master-Detail Group Leaders Pane */}
      <Suspense fallback={<GroupLeadersSidebarSkeleton />}>
        <GroupLeadersSidebarLoader />
      </Suspense>

      {/* Main Group Roster Detail Pane */}
      <div className="flex-1 min-w-0 w-full flex flex-col min-h-0 p-3 sm:p-4 bg-card">
        {children}
      </div>
    </div>
  );
}
