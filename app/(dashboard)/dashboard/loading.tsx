import { Skeleton } from "@/components/ui/skeleton";
import { Card, CardContent, CardHeader } from "@/components/ui/card";

export default function DashboardPageLoading() {
  return (
    <div className="space-y-6 animate-in fade-in-50 duration-150">
      {/* Event Header & Operational Command Card Skeleton */}
      <Card className="bg-card border-border shadow-none">
        <CardContent className="p-5 sm:p-6 space-y-5">
          {/* Top Row: Event Identification + Quick Action Buttons */}
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 border-b border-border/60 pb-5">
            <div className="space-y-2">
              <Skeleton className="h-7 w-64 sm:w-80" />
              <div className="flex items-center gap-2">
                <Skeleton className="h-4 w-28" />
                <Skeleton className="h-4 w-32" />
              </div>
            </div>

            {/* Quick Actions Skeleton */}
            <div className="flex flex-wrap items-center gap-2">
              <Skeleton className="h-8 w-24 rounded-md" />
              <Skeleton className="h-8 w-24 rounded-md" />
              <Skeleton className="h-8 w-20 rounded-md" />
              <Skeleton className="h-8 w-28 rounded-md" />
              <Skeleton className="h-8 w-28 rounded-md" />
            </div>
          </div>

          {/* Typography-First Metrics Grid Skeleton */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 pt-1">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="space-y-1.5">
                <Skeleton className="h-3.5 w-24" />
                <Skeleton className="h-7 w-20" />
              </div>
            ))}
          </div>

          {/* Progress Overview Bar Skeleton */}
          <div className="space-y-2 pt-2 border-t border-border/50">
            <div className="flex items-center justify-between">
              <Skeleton className="h-4 w-36" />
              <Skeleton className="h-4 w-28" />
            </div>
            <Skeleton className="h-2 w-full rounded-full" />
          </div>
        </CardContent>
      </Card>

      {/* 5-Step Actionable Checklist Card Skeleton */}
      <Card className="border-border shadow-none">
        <CardHeader className="p-5 pb-3 border-b border-border/60">
          <div className="flex items-center justify-between">
            <Skeleton className="h-5 w-44" />
            <Skeleton className="h-5 w-20 rounded-full" />
          </div>
        </CardHeader>
        <CardContent className="p-0 divide-y divide-border/60">
          {[1, 2, 3, 4, 5].map((i) => (
            <div
              key={i}
              className="p-4 sm:p-5 flex items-start justify-between gap-3"
            >
              <div className="flex items-start gap-3 w-full max-w-md">
                <Skeleton className="size-5 rounded-full shrink-0 mt-0.5" />
                <div className="space-y-1.5 w-full">
                  <Skeleton className="h-4 w-48 sm:w-64" />
                  <Skeleton className="h-3.5 w-full max-w-sm" />
                </div>
              </div>
              <Skeleton className="h-8 w-24 rounded-md shrink-0" />
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}
