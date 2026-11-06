import { Skeleton } from "@/components/ui/skeleton"

export default function GroupsLoading() {
  return (
    <div className="flex-1 flex flex-col min-h-0 md:h-full gap-2 sm:gap-2.5 animate-in fade-in-50 duration-150">
      {/* Page Header */}
      <div className="shrink-0 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="space-y-1">
          <Skeleton className="h-6 w-32" />
          <Skeleton className="h-4 w-72" />
        </div>
        <Skeleton className="h-9 w-36 rounded-md" />
      </div>

      {/* Filter Chips & Search Bar */}
      <div className="shrink-0 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5">
        <Skeleton className="h-9 w-full sm:w-72" />
        <div className="flex items-center gap-1.5 overflow-x-auto">
          <Skeleton className="h-8 w-20 rounded-md" />
          <Skeleton className="h-8 w-32 rounded-md" />
          <Skeleton className="h-8 w-24 rounded-md" />
        </div>
      </div>

      {/* Group Directory Table Card Skeleton */}
      <div className="flex-1 min-h-[440px] md:min-h-[540px] rounded-lg border border-border bg-card overflow-hidden flex flex-col shadow-none">
        <div className="h-11 border-b border-border bg-muted/40 flex items-center px-4 gap-6">
          <Skeleton className="h-4 w-10" />
          <Skeleton className="h-4 w-40" />
          <Skeleton className="h-4 w-36" />
          <Skeleton className="h-4 w-24 text-center mx-auto" />
          <Skeleton className="h-4 w-12 ml-auto" />
        </div>
        <div className="divide-y divide-border p-0">
          {[1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
            <div key={i} className="h-[52px] flex items-center px-4 gap-6">
              <Skeleton className="h-4 w-8" />
              <div className="space-y-1 w-40">
                <Skeleton className="h-4 w-32" />
                <Skeleton className="h-3 w-20" />
              </div>
              <div className="space-y-1 w-36">
                <Skeleton className="h-4 w-28" />
                <Skeleton className="h-3 w-16" />
              </div>
              <Skeleton className="h-5 w-16 mx-auto rounded-md" />
              <Skeleton className="h-4 w-4 ml-auto" />
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
