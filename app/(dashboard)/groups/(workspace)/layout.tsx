import { ReactNode, Suspense } from "react";
import {
  GroupLeadersSidebarLoader,
  GroupLeadersSidebarSkeleton,
} from "@/features/groups/components/group-leaders-sidebar-loader";

export default function GroupsWorkspaceLayout({
  children,
}: {
  children: ReactNode;
}) {
  return (
    <div className="command-sheet flex flex-col lg:flex-row items-stretch flex-1 min-h-0">
      {/* Persistent Flush Master-Detail Group Leaders Pane */}
      <Suspense fallback={<GroupLeadersSidebarSkeleton />}>
        <GroupLeadersSidebarLoader />
      </Suspense>

      {/* Main Group Roster Detail Pane */}
      <div className="flex-1 min-w-0 w-full flex flex-col min-h-0 p-2.5 sm:p-3 bg-card">
        {children}
      </div>
    </div>
  );
}
