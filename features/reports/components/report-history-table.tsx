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
import { SearchIcon, ArrowRightIcon, FileTextIcon } from "@/lib/icons";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

import type { ReportRunListItem } from "../services/snapshot-service";
import type { ReportType } from "@/server/db/schema";
import { enToBnDigits } from "@/domain/reports/badge-type-mapper";
import { EmptyState } from "@/components/ui/empty-state";
import { useI18n } from "@/lib/i18n";

interface ReportHistoryTableProps {
  runs: ReportRunListItem[];
  total: number;
  currentPage: number;
}

const TYPE_CONFIG: Record<
  string,
  { label: string; badgeClass: string }
> = {
  combined: {
    label: "সম্মিলিত",
    badgeClass: "bg-[var(--status-info-bg)] text-[var(--status-info)] border-[var(--status-info-border)]",
  },
  leadership: {
    label: "শীর্ষ নেতৃত্ব",
    badgeClass: "bg-[var(--status-warning-bg)] text-[var(--status-warning)] border-[var(--status-warning-border)]",
  },
  group_single: {
    label: "একক গ্রুপ",
    badgeClass: "bg-[var(--status-success-bg)] text-[var(--status-success)] border-[var(--status-success-border)]",
  },
  group_all: {
    label: "সকল গ্রুপ",
    badgeClass: "bg-secondary text-secondary-foreground border-border",
  },
};

export function ReportHistoryTable({
  runs,
  total,
}: ReportHistoryTableProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [, startTransition] = useTransition();
  const { t, locale } = useI18n();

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
      {/* SearchIcon and Type Filter Tabs */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        <div className="flex items-center gap-1.5 p-1 bg-muted/50 rounded-lg border border-border/80 self-start">
          <Button
            type="button"
            variant={!currentType ? "secondary" : "ghost"}
            size="sm"
            onClick={() => updateFilters("")}
            className="h-8 text-xs font-medium"
          >
            {t.reports.allReportsFilter} ({enToBnDigits(total)})
          </Button>
          <Button
            type="button"
            variant={currentType === "combined" ? "secondary" : "ghost"}
            size="sm"
            onClick={() => updateFilters("combined")}
            className="h-8 text-xs font-medium"
          >
            {t.reports.combinedFilter}
          </Button>
          <Button
            type="button"
            variant={currentType === "group_single" ? "secondary" : "ghost"}
            size="sm"
            onClick={() => updateFilters("group_single")}
            className="h-8 text-xs font-medium"
          >
            {t.reports.singleGroupFilter}
          </Button>
          <Button
            type="button"
            variant={currentType === "group_all" ? "secondary" : "ghost"}
            size="sm"
            onClick={() => updateFilters("group_all")}
            className="h-8 text-xs font-medium"
          >
            {t.reports.allGroupsFilter}
          </Button>
        </div>

        <div className="relative w-full sm:w-64">
          <SearchIcon className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
          <Input
            data-page-search="primary"
            aria-keyshortcuts="Control+F"
            type="search"
            placeholder={t.reports.searchByEvent}
            defaultValue={currentSearch}
            onChange={(e) => updateFilters(undefined, e.target.value)}
            className="pl-9 h-9 text-base sm:text-sm"
          />
        </div>
      </div>

      {/* Table */}
      <div className="rounded-md border border-border bg-card">
        <Table>
          <TableHeader>
            <TableRow className="bg-muted/40 text-xs">
              <TableHead className="px-4 py-3 font-medium text-muted-foreground">{t.reports.colDateTime}</TableHead>
              <TableHead className="px-4 py-3 font-medium text-muted-foreground">{t.reports.colType}</TableHead>
              <TableHead className="px-4 py-3 font-medium text-muted-foreground">{t.reports.colEventDesc}</TableHead>
              <TableHead className="px-4 py-3 font-medium text-muted-foreground">{t.reports.colNotes}</TableHead>
              <TableHead className="px-4 py-3 font-medium text-muted-foreground text-center">{t.reports.colRecordCount}</TableHead>
              <TableHead className="px-4 py-3 font-medium text-muted-foreground">{t.reports.colCreator}</TableHead>
              <TableHead className="px-4 py-3 font-medium text-muted-foreground text-right">
                <span className="sr-only">{locale === "en" ? "More options" : "আরও অপশন"}</span>
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {runs.length === 0 ? (
              <TableRow className="hover:bg-transparent border-0">
                <TableCell colSpan={7} className="border-0 p-0 text-center align-middle">
                  <div className="flex min-h-[280px] w-full items-center justify-center">
                    <EmptyState
                      icon={FileTextIcon}
                      title={t.reports.noArchivedReports}
                      description={t.reports.noArchivedReportsDesc}
                      action={{
                        label: t.reports.goToReportCentre,
                        href: "/reports",
                        icon: FileTextIcon,
                      }}
                      className="border-0 rounded-none bg-transparent shadow-none py-10"
                    />
                  </div>
                </TableCell>
              </TableRow>
            ) : (
              runs.map((run) => {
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
                      <div className="text-xs text-muted-foreground mt-0.5">
                        {run.divisionName} • {run.reportDate}
                      </div>
                    </TableCell>
                    <TableCell className="px-4 py-3 text-xs text-muted-foreground">
                      {run.notes ? (
                        <span className="line-clamp-1">{run.notes}</span>
                      ) : (
                        "—"
                      )}
                    </TableCell>
                    <TableCell className="px-4 py-3 text-center font-mono font-medium text-xs tabular-nums">
                      {enToBnDigits(run.rowCount)}
                    </TableCell>
                    <TableCell className="px-4 py-3 text-xs">
                      <div className="font-medium text-foreground">
                        {run.creatorName ?? "সিস্টেম"}
                      </div>
                      <div className="text-xs font-mono text-muted-foreground">
                        {run.creatorEmail ?? "—"}
                      </div>
                    </TableCell>
                    <TableCell className="px-4 py-3 text-right whitespace-nowrap">
                      <Link
                        href={`/reports/history/${run.id}`}
                        className={buttonVariants({ variant: "outline", size: "xs", className: "gap-1" })}
                      >
                        <span>{locale === "en" ? "Archived Copy" : "সংরক্ষিত কপি"}</span>
                        <ArrowRightIcon className="size-3" />
                      </Link>
                    </TableCell>
                  </TableRow>
                );
              })
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
