import { Suspense } from "react";
import { redirect } from "next/navigation";
import { getCurrentActor } from "@/server/auth";
import { hasPermission } from "@/domain/authorization";
import { getCachedIssuesWorkbenchData } from "@/server/cache/queries";
import { IssuesWorkbenchClient } from "@/features/issues/components/issues-workbench-client";
import { Skeleton } from "@/components/ui/skeleton";

export const metadata = {
  title: "সমস্যা কেন্দ্র — CPDS DEX",
};

function IssuesWorkbenchSkeleton() {
  return (
    <div
      className="command-sheet flex flex-col flex-1 min-h-0"
      aria-busy="true"
      aria-label="সমস্যা কেন্দ্র লোড হচ্ছে"
    >
      <div className="command-sheet-header shrink-0">
        <div className="flex items-center gap-2.5">
          <Skeleton className="h-5 w-28 rounded-sm" />
          <Skeleton className="h-6 w-24 rounded-sm" />
        </div>
        <div className="flex items-center gap-1.5">
          <Skeleton className="h-8 w-20 rounded-md" />
          <Skeleton className="h-8 w-24 rounded-md" />
        </div>
      </div>
      <div className="flex flex-col lg:flex-row flex-1 min-h-0">
        <div className="w-full lg:w-72 xl:w-80 shrink-0 border-b lg:border-b-0 lg:border-r border-border bg-muted/20 p-3 space-y-2">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <Skeleton key={i} className="h-9 w-full rounded-md" />
          ))}
        </div>
        <div className="flex-1 p-4 space-y-3 bg-card">
          <Skeleton className="h-6 w-52 rounded-sm" />
          <Skeleton className="h-4 w-80 rounded-sm" />
          <div className="space-y-2 pt-2">
            {[1, 2, 3, 4].map((i) => (
              <Skeleton key={i} className="h-14 w-full rounded-md" />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

async function IssuesPageLoader({
  searchParams,
}: {
  searchParams: Promise<{ category?: string }>;
}) {
  const [actor, resolved] = await Promise.all([
    getCurrentActor(),
    searchParams,
  ]);
  if (!actor) {
    redirect("/login");
  }
  if (!hasPermission(actor.role, "reports:view")) {
    redirect("/dashboard");
  }

  const data = await getCachedIssuesWorkbenchData(actor);

  return (
    <IssuesWorkbenchClient
      initialData={data}
      initialCategory={resolved.category}
    />
  );
}

export default function IssuesPage({
  searchParams,
}: {
  searchParams: Promise<{ category?: string }>;
}) {
  return (
    <Suspense fallback={<IssuesWorkbenchSkeleton />}>
      <IssuesPageLoader searchParams={searchParams} />
    </Suspense>
  );
}
