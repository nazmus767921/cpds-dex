"use client";

import { useCallback, useDeferredValue, useEffect, useMemo, useRef, useState } from "react";
import { useVirtualizer } from "@tanstack/react-virtual";

import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { getBadgeColorClass } from "@/lib/badge-colors";
import { Input } from "@/components/ui/input";
import { EmptyState } from "@/components/ui/empty-state";
import { ExportReportDialog } from "./export-report-dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { SearchIcon, MembersIcon } from "@/lib/icons";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { formatBangladeshiPhone } from "@/domain/people/phone";
import { enToBnDigits } from "@/domain/reports/badge-type-mapper";
import { useI18n } from "@/lib/i18n";
import type {
  BadgeTypeColor,
  CombinedReportRow,
  CombinedReportTier,
} from "@/domain/reports/types";

interface CombinedReportPreviewTableProps {
  rows: CombinedReportRow[];
  metadata?: {
    eventName: string;
    divisionName: string;
    reportDate: string;
  };
  hideExportDialog?: boolean;
}

const ROW_HEIGHT = 56;
const HEADER_HEIGHT = 48;
const TOTAL_COLUMNS = 9;
const estimateRowSize = () => ROW_HEIGHT;

function getTierLabelBn(tier: CombinedReportTier): string {
  switch (tier) {
    case "deputy_head":
      return "উপ-প্রধান";
    case "assistant_deputy_head":
      return "সহকারী উপ-প্রধান";
    case "group_leader":
      return "গ্রুপ লিডার";
    case "group_member":
      return "আনসার";
  }
}

export function CombinedReportPreviewTable({
  rows,
  metadata,
  hideExportDialog,
}: CombinedReportPreviewTableProps) {
  const parentRef = useRef<HTMLDivElement>(null);
  const [isScrolled, setIsScrolled] = useState(false);
  const [snappedHeight, setSnappedHeight] = useState<number | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const deferredSearchQuery = useDeferredValue(searchQuery);
  const [selectedTier, setSelectedTier] = useState<string>("all");
  const { t, locale } = useI18n();

  // Snap scroll viewport to whole rows to prevent fractional layout jitter
  useEffect(() => {
    const scroller = parentRef.current;
    const container = scroller?.parentElement;
    if (!scroller || !container) return;

    const update = () => {
      const available = container.clientHeight;
      const chrome = scroller.offsetHeight - scroller.clientHeight;
      const usable = available - chrome;
      const rowCount = Math.floor((usable - HEADER_HEIGHT) / ROW_HEIGHT);
      setSnappedHeight(
        rowCount >= 1 ? chrome + HEADER_HEIGHT + rowCount * ROW_HEIGHT : null
      );
    };

    update();
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(update);
    observer.observe(container);
    observer.observe(scroller);
    return () => observer.disconnect();
  }, []);

  const tierCounts = useMemo(() => {
    const counts = {
      all: rows.length,
      deputy_head: 0,
      assistant_deputy_head: 0,
      group_leader: 0,
      group_member: 0,
    };
    for (const row of rows) {
      if (row.tier in counts) {
        counts[row.tier] += 1;
      }
    }
    return counts;
  }, [rows]);

  const filteredRows = useMemo(() => {
    return rows.filter((row) => {
      // Tier filter
      if (selectedTier !== "all" && row.tier !== selectedTier) {
        return false;
      }

      // SearchIcon query filter with deferred query to keep typing responsive
      if (!deferredSearchQuery.trim()) {
        return true;
      }

      const q = deferredSearchQuery.toLowerCase().trim();
      const matchesName = row.name.toLowerCase().includes(q);
      const matchesBadge = row.badgeNoOriginal?.toLowerCase().includes(q);
      const matchesAnsarId = row.ansarId?.toLowerCase().includes(q);
      const matchesCode = row.codeNo?.toLowerCase().includes(q);
      const matchesPhone = row.phone?.toLowerCase().includes(q);

      return (
        matchesName ||
        matchesBadge ||
        matchesAnsarId ||
        matchesCode ||
        matchesPhone
      );
    });
  }, [rows, selectedTier, deferredSearchQuery]);

  const getItemKey = useCallback(
    (index: number) => filteredRows[index]?.personId ?? index,
    [filteredRows]
  );

  const getScrollElement = useCallback(() => parentRef.current, []);

  const rowVirtualizer = useVirtualizer({
    count: filteredRows.length,
    getScrollElement,
    estimateSize: estimateRowSize,
    scrollMargin: HEADER_HEIGHT,
    overscan: 12,
    getItemKey,
    initialRect: { width: 1000, height: 800 },
  });

  const virtualRows = rowVirtualizer.getVirtualItems();
  const totalSize = rowVirtualizer.getTotalSize();
  const paddingTop =
    virtualRows.length > 0
      ? Math.max(0, (virtualRows[0]?.start ?? 0) - HEADER_HEIGHT)
      : 0;
  const paddingBottom =
    virtualRows.length > 0
      ? Math.max(
          0,
          totalSize -
            ((virtualRows[virtualRows.length - 1]?.end ?? 0) - HEADER_HEIGHT)
        )
      : 0;

  const stickyHeaderCellClass = cn(
    "sticky top-0 z-20 select-none transition-colors duration-150 ease-out",
    isScrolled ? "bg-muted" : "bg-card"
  );

  return (
    <div className="flex-1 min-h-0 flex flex-col gap-4">
      {/* Table Controls: SearchIcon & Tier Tabs */}
      <div className="shrink-0 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative w-full sm:w-80">
          <SearchIcon className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            data-page-search="primary"
            aria-keyshortcuts="Control+F"
            placeholder={
              locale === "en"
                ? "Search by name, badge, ID, or mobile..."
                : "নাম, ব্যাজ নং, আইডি বা মোবাইল খুঁজুন..."
            }
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-8 text-base sm:text-sm"
          />
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 w-full sm:w-auto overflow-x-auto">
          <Tabs
            value={selectedTier}
            onValueChange={setSelectedTier}
            className="w-full sm:w-auto"
          >
            <TabsList className="inline-flex w-max min-w-full sm:w-auto">
              <TabsTrigger
                value="all"
                className="text-xs tabular-nums normal-case tracking-normal"
              >
                {locale === "en" ? `All Tiers (${enToBnDigits(tierCounts.all)})` : `সকল স্তর (${enToBnDigits(tierCounts.all)})`}
              </TabsTrigger>
              <TabsTrigger
                value="deputy_head"
                className="text-xs tabular-nums normal-case tracking-normal"
              >
                {`উপ-প্রধান (${enToBnDigits(tierCounts.deputy_head)})`}
              </TabsTrigger>
              <TabsTrigger
                value="assistant_deputy_head"
                className="text-xs tabular-nums normal-case tracking-normal"
              >
                {`সহকারী উপ-প্রধান (${enToBnDigits(tierCounts.assistant_deputy_head)})`}
              </TabsTrigger>
              <TabsTrigger
                value="group_leader"
                className="text-xs tabular-nums normal-case tracking-normal"
              >
                {`গ্রুপ লিডার (${enToBnDigits(tierCounts.group_leader)})`}
              </TabsTrigger>
              <TabsTrigger
                value="group_member"
                className="text-xs tabular-nums normal-case tracking-normal"
              >
                {locale === "en" ? `Members (${enToBnDigits(tierCounts.group_member)})` : `আনসার (${enToBnDigits(tierCounts.group_member)})`}
              </TabsTrigger>
            </TabsList>
          </Tabs>

          {!hideExportDialog && (
            <ExportReportDialog initialMetadata={metadata} />
          )}
        </div>
      </div>

      {/* Virtualized Roster Data Table Container */}
      <div
        ref={parentRef}
        onScroll={(e) => {
          const scrolled = e.currentTarget.scrollTop > 2;
          if (scrolled !== isScrolled) {
            setIsScrolled(scrolled);
          }
        }}
        style={{ maxHeight: snappedHeight ?? undefined }}
        className="flex-1 min-h-0 overflow-y-auto overflow-x-hidden rounded-md border border-border bg-card relative transform-gpu [contain:paint]"
      >
        <Table
          noContainer
          className={cn(
            "table-fixed w-full border-collapse",
            filteredRows.length === 0 && "h-full"
          )}
        >
            <TableHeader className="sticky top-0 z-20 bg-card">
              <TableRow className="bg-muted/40 hover:bg-muted/40 h-12">
                <TableHead
                  className={`w-[5%] text-center font-semibold px-1 ${stickyHeaderCellClass}`}
                  scope="col"
                >
                  {t.groupDetails.tableColSerial}
                </TableHead>
                <TableHead
                  className={`w-[8%] text-center font-semibold px-1 ${stickyHeaderCellClass}`}
                  scope="col"
                >
                  {t.groupDetails.tableColBadge}
                </TableHead>
                <TableHead
                  className={`w-[9%] text-center font-semibold px-1 ${stickyHeaderCellClass}`}
                  scope="col"
                >
                  {t.reports.tier}
                </TableHead>
                <TableHead
                  className={`w-[20%] text-left font-semibold px-2 ${stickyHeaderCellClass}`}
                  scope="col"
                >
                  {t.groupDetails.tableColName}
                </TableHead>
                <TableHead
                  className={`w-[11%] text-center font-semibold px-1 ${stickyHeaderCellClass}`}
                  scope="col"
                >
                  {t.groupDetails.tableColAnsarId}
                </TableHead>
                <TableHead
                  className={`w-[11%] text-center font-semibold px-1 ${stickyHeaderCellClass}`}
                  scope="col"
                >
                  {t.groupDetails.tableColCode}
                </TableHead>
                <TableHead
                  className={`w-[12%] text-center font-semibold px-1 ${stickyHeaderCellClass}`}
                  scope="col"
                >
                  {t.groupDetails.tableColPhone}
                </TableHead>
                <TableHead
                  className={`w-[12%] text-left font-semibold px-2 ${stickyHeaderCellClass}`}
                  scope="col"
                >
                  {t.groupDetails.tableColFather}
                </TableHead>
                <TableHead
                  className={`w-[12%] text-left font-semibold px-2 ${stickyHeaderCellClass}`}
                  scope="col"
                >
                  {t.groupDetails.tableColMother}
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody className={filteredRows.length === 0 ? "h-full" : undefined}>
              {filteredRows.length === 0 ? (
                <TableRow className="h-full hover:bg-transparent border-0">
                  <TableCell
                    colSpan={TOTAL_COLUMNS}
                    className="h-full border-0 p-0 text-center align-middle"
                  >
                    <div className="flex h-full min-h-[260px] w-full items-center justify-center">
                      <EmptyState
                        icon={searchQuery.trim() ? SearchIcon : MembersIcon}
                        title={
                          searchQuery.trim()
                            ? t.reports.noAnsarsMatched
                            : locale === "en"
                            ? "No personnel included in the combined roster"
                            : "সম্মিলিত তালিকায় কোনো আনসার অন্তর্ভুক্ত নেই"
                        }
                        description={
                          searchQuery.trim()
                            ? locale === "en"
                              ? `No personnel records match "${searchQuery}".`
                              : `"${searchQuery}" এর সাথে মিলে এমন কোনো কর্মী রেকর্ড পাওয়া যায়নি।`
                            : t.reports.combinedEmptyDesc
                        }
                        action={
                          searchQuery.trim()
                            ? {
                                label: t.reports.resetSearch,
                                onClick: () => setSearchQuery(""),
                              }
                            : undefined
                        }
                        className="border-0 rounded-none bg-transparent shadow-none py-10"
                      />
                    </div>
                  </TableCell>
                </TableRow>
              ) : (
                <>
              {paddingTop > 0 && (
                <tr aria-hidden="true">
                  <td
                    colSpan={TOTAL_COLUMNS}
                    style={{ height: `${paddingTop}px`, padding: 0, border: 0 }}
                  />
                </tr>
              )}
              {virtualRows.map((virtualRow) => {
                const row = filteredRows[virtualRow.index];
                if (!row) return null;

                return (
                  <TableRow
                    key={virtualRow.key}
                    data-index={virtualRow.index}
                    className="transition-colors hover:bg-muted/50 h-[56px] max-h-[56px] box-border"
                  >
                    <TableCell className="w-[5%] text-center font-mono tabular-nums font-semibold text-muted-foreground py-2 h-[56px] px-1">
                      {row.serialNoBn}
                    </TableCell>
                    <TableCell className="w-[8%] text-center font-mono tabular-nums font-semibold text-primary py-2 h-[56px] truncate px-1">
                      {row.badgeNoOriginal || "—"}
                    </TableCell>
                    <TableCell className="w-[9%] text-center py-2 h-[56px] px-1">
                      <span
                        className={cn(
                          "inline-flex items-center px-1.5 py-0.5 rounded text-xs font-semibold select-none truncate max-w-full",
                          getBadgeColorClass(row.badgeTypeLabel)
                        )}
                      >
                        {row.badgeTypeLabel}
                      </span>
                    </TableCell>
                    <TableCell className="w-[20%] font-medium text-foreground py-2 h-[56px] truncate px-2">
                      {row.name}
                    </TableCell>
                    <TableCell className="w-[11%] text-center font-mono uppercase tabular-nums text-xs py-2 h-[56px] truncate px-1">
                      {row.ansarId || "—"}
                    </TableCell>
                    <TableCell className="w-[11%] text-center font-mono uppercase tabular-nums text-xs py-2 h-[56px] truncate px-1">
                      {row.codeNo || "—"}
                    </TableCell>
                    <TableCell className="w-[12%] text-center font-mono tabular-nums text-xs py-2 h-[56px] truncate px-1">
                      {row.phone ? formatBangladeshiPhone(row.phone) : "—"}
                    </TableCell>
                    <TableCell className="w-[12%] text-xs text-muted-foreground py-2 h-[56px] truncate px-2">
                      {row.fatherName || "—"}
                    </TableCell>
                    <TableCell className="w-[12%] text-xs text-muted-foreground py-2 h-[56px] truncate px-2">
                      {row.motherName || "—"}
                    </TableCell>
                  </TableRow>
                );
              })}
              {paddingBottom > 0 && (
                <tr aria-hidden="true">
                  <td
                    colSpan={TOTAL_COLUMNS}
                    style={{
                      height: `${paddingBottom}px`,
                      padding: 0,
                      border: 0,
                    }}
                  />
                </tr>
              )}
                </>
              )}
            </TableBody>
          </Table>
        </div>
    </div>
  );
}
