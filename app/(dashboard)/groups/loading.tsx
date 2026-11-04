import { Skeleton } from "@/components/ui/skeleton"

export default function GroupsLoading() {
  return (
    <div className="flex-1 flex flex-col min-h-0 md:h-full gap-3 sm:gap-4 animate-in fade-in-50 duration-150">
      {/* Page Header */}
      <div className="shrink-0 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="space-y-1.5">
          <Skeleton className="h-7 w-20" />
          <Skeleton className="h-4 w-80" />
        </div>
        <Skeleton className="h-9 w-36" />
      </div>

      {/* Filter Chips & Search Bar */}
      <div className="shrink-0 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <Skeleton className="h-9 w-full sm:w-72" />
        <div className="flex items-center gap-1.5 overflow-x-auto">
          <Skeleton className="h-8 w-20 rounded-full" />
          <Skeleton className="h-8 w-32 rounded-full" />
          <Skeleton className="h-8 w-24 rounded-full" />
        </div>
      </div>

      {/* Group Directory Table Card Skeleton */}
      <div className="flex-1 min-h-[400px] rounded-lg border border-border bg-card overflow-hidden flex flex-col shadow-xs">
        <div className="h-12 border-b border-border bg-muted/40 flex items-center px-4 gap-6">
          <Skeleton className="h-4 w-10" />
          <Skeleton className="h-4 w-40" />
          <Skeleton className="h-4 w-36" />
          <Skeleton className="h-4 w-24 text-center mx-auto" />
          <Skeleton className="h-4 w-12 ml-auto" />
        </div>
        <div className="divide-y divide-border p-0">
          {[1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
            <div key={i} className="h-14 flex items-center px-4 gap-6">
              <Skeleton className="h-4 w-8" />
              <div className="space-y-1 w-40">
                <Skeleton className="h-4 w-32" />
                <Skeleton className="h-3 w-20" />
              </div>
              <div className="space-y-1 w-36">
                <Skeleton className="h-4 w-28" />
                <Skeleton className="h-3 w-16" />
              </div>
              <Skeleton className="h-5 w-16 mx-auto rounded-full" />
              <Skeleton className="h-8 w-8 ml-auto rounded-md" />
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
