"use client";

import Link from "next/link";
import { useRouter, usePathname, useSearchParams } from "next/navigation";
import { useTransition } from "react";
import {
  Table,
  TableHeader,
  TableBody,
  TableHead,
  TableRow,
  TableCell,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  FileText,
  Search,
  ArrowRight,
  Download,
  Calendar,
  Layers,
} from "lucide-react";
import type { ReportRunListItem } from "../services/snapshot-service";
import type { ReportType } from "@/server/db/schema";

interface ReportHistoryTableProps {
  runs: ReportRunListItem[];
  total: number;
  currentPage: number;
}

const TYPE_CONFIG: Record<
  ReportType,
  { label: string; badgeClass: string }
> = {
  combined: {
    label: "সম্মিলিত",
    badgeClass: "bg-emerald-500/10 text-emerald-700 border-emerald-500/30",
  },
  group_single: {
    label: "একক গ্রুপ",
    badgeClass: "bg-blue-500/10 text-blue-700 border-blue-500/30",
  },
  group_all: {
    label: "সকল গ্রুপ",
    badgeClass: "bg-purple-500/10 text-purple-700 border-purple-500/30",
  },
};

export function ReportHistoryTable({
  runs,
  total,
  currentPage,
}: ReportHistoryTableProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [isPending, startTransition] = useTransition();

  const currentType = searchParams.get("reportType") || "";
  const currentSearch = searchParams.get("search") || "";

  const updateFilters = (newType?: string, newSearch?: string) => {
    const params = new URLSearchParams(searchParams.toString());
    if (newType !== undefined) {
      if (newType) params.set("reportType", newType);
      else params.delete("reportType");
    }
    if (newSearch !== undefined) {
      if (newSearch.trim()) params.set("search", newSearch.trim());
      else params.delete("search");
    }
    params.set("page", "1");
    startTransition(() => {
      router.replace(`${pathname}?${params.toString()}`);
    });
  };

  return (
    <div className="space-y-4">
      {/* Search and Type Filter Tabs */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        <div className="flex items-center gap-1.5 p-1 bg-muted/50 rounded-lg border border-border/80 self-start">
          <Button
            type="button"
            variant={!currentType ? "secondary" : "ghost"}
            size="sm"
            onClick={() => updateFilters("")}
            className="h-8 text-xs font-medium"
          >
            সবগুলো ({total})
          </Button>
          <Button
            type="button"
            variant={currentType === "combined" ? "secondary" : "ghost"}
            size="sm"
            onClick={() => updateFilters("combined")}
            className="h-8 text-xs font-medium"
          >
            সম্মিলিত
          </Button>
          <Button
            type="button"
            variant={currentType === "group_single" ? "secondary" : "ghost"}
            size="sm"
            onClick={() => updateFilters("group_single")}
            className="h-8 text-xs font-medium"
          >
            একক গ্রুপ
          </Button>
          <Button
            type="button"
            variant={currentType === "group_all" ? "secondary" : "ghost"}
            size="sm"
            onClick={() => updateFilters("group_all")}
            className="h-8 text-xs font-medium"
          >
            সকল গ্রুপ
          </Button>
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
          <Input
            type="search"
            placeholder="অনুষ্ঠানের নাম দিয়ে খুঁজুন..."
            defaultValue={currentSearch}
            onChange={(e) => updateFilters(undefined, e.target.value)}
            className="pl-9 h-8 text-xs"
          />
        </div>
      </div>

      {/* Table */}
      <div className="rounded-md border border-border bg-card">
        {runs.length === 0 ? (
          <div className="p-12 text-center text-sm text-muted-foreground">
            কোনো প্রতিবেদন ইতিহাস পাওয়া যায়নি।
          </div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow className="bg-muted/40 text-xs">
                <TableHead className="px-4 py-3 font-medium text-muted-foreground">তারিখ ও সময়</TableHead>
                <TableHead className="px-4 py-3 font-medium text-muted-foreground">ধরন</TableHead>
                <TableHead className="px-4 py-3 font-medium text-muted-foreground">অনুষ্ঠানের নাম ও বিবরণ</TableHead>
                <TableHead className="px-4 py-3 font-medium text-muted-foreground">নোট / সংস্করণ</TableHead>
                <TableHead className="px-4 py-3 font-medium text-muted-foreground text-center">রেকর্ড সংখ্যা</TableHead>
                <TableHead className="px-4 py-3 font-medium text-muted-foreground">প্রস্তুতকারক</TableHead>
                <TableHead className="px-4 py-3 font-medium text-muted-foreground text-right">কার্যক্রম</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {runs.map((run) => {
                const typeCfg = TYPE_CONFIG[run.reportType] || {
                  label: run.reportType,
                  badgeClass: "",
                };
                return (
                  <TableRow key={run.id} className="hover:bg-muted/30">
                    <TableCell className="px-4 py-3 text-xs font-mono whitespace-nowrap text-muted-foreground tabular-nums">
                      {new Date(run.createdAt).toLocaleString("bn-BD", {
                        year: "numeric",
                        month: "short",
                        day: "numeric",
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </TableCell>
                    <TableCell className="px-4 py-3">
                      <Badge
                        variant="outline"
                        className={`text-xs font-medium ${typeCfg.badgeClass}`}
                      >
                        {typeCfg.label}
                      </Badge>
                    </TableCell>
                    <TableCell className="px-4 py-3">
                      <div className="font-semibold text-foreground text-xs sm:text-sm">
                        {run.eventName}
                      </div>
                      <div className="text-[11px] text-muted-foreground mt-0.5">
                        {run.divisionName} • {run.locationName} • {run.reportDate}
                      </div>
                    </TableCell>
                    <TableCell className="px-4 py-3 text-xs text-muted-foreground">
                      {run.notes ? (
                        <span className="font-medium text-foreground bg-secondary/40 px-2 py-0.5 rounded text-[11px]">
                          {run.notes}
                        </span>
                      ) : (
                        <span className="text-muted-foreground/60">-</span>
                      )}
                    </TableCell>
                    <TableCell className="px-4 py-3 text-xs text-center font-mono tabular-nums text-foreground font-semibold">
                      {run.rowCount}
                    </TableCell>
                    <TableCell className="px-4 py-3">
                      <div className="text-xs font-medium text-foreground">
                        {run.creatorName ?? "System"}
                      </div>
                      <div className="text-[11px] font-mono text-muted-foreground">
                        {run.creatorEmail ?? "-"}
                      </div>
                    </TableCell>
                    <TableCell className="px-4 py-3 text-right whitespace-nowrap">
                      <Link
                        href={`/reports/history/${run.id}`}
                        className={buttonVariants({ variant: "outline", size: "xs", className: "gap-1" })}
                      >
                        <span>স্ন্যাপশট দেখুন</span>
                        <ArrowRight className="size-3" />
                      </Link>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        )}
      </div>
    </div>
  );
}
