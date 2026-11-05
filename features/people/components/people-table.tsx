"use client";

import { useRef, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useVirtualizer } from "@tanstack/react-virtual";
import { cn } from "@/lib/utils";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { MoreHorizontal, Eye, Edit, Archive, Users, UserPlus } from "lucide-react";
import { getBadgeColorClass } from "@/lib/badge-colors";
import { formatBangladeshiPhone } from "@/domain/people/phone";
import type { PersonItem } from "./person-panel";
import { enToBnDigits } from "@/domain/reports/badge-type-mapper";
import { EmptyState } from "@/components/ui/empty-state";
import { InlineEditableCell } from "@/features/reports/components/inline-editable-cell";

export interface PeopleTableProps {
  items: PersonItem[];
  page: number;
  pageSize: number;
  filter?: string;
  selectedIds?: string[];
  onToggleSelect?: (id: string) => void;
  onToggleSelectAll?: () => void;
  canEdit: boolean;
  canArchive: boolean;
  onView: (person: PersonItem) => void;
  onEdit: (person: PersonItem) => void;
  onArchive: (person: PersonItem) => void;
  departmentPrefix?: string;
  onBadgeUpdated?: (personId: string, newBadge: string | null) => void;
}

const ROW_HEIGHT = 56;
const HEADER_HEIGHT = 48;

export function PeopleTable({
  items,
  page,
  pageSize,
  filter = "all",
  selectedIds = [],
  onToggleSelect,
  onToggleSelectAll,
  canEdit,
  canArchive,
  onView,
  onEdit,
  onArchive,
  departmentPrefix,
  onBadgeUpdated,
}: PeopleTableProps) {
  const parentRef = useRef<HTMLDivElement>(null);
  const [isScrolled, setIsScrolled] = useState(false);
  const [snappedHeight, setSnappedHeight] = useState<number | null>(null);

  // Snap the scroll viewport to whole rows so the bottom border lands on a
  // row boundary instead of slicing the next row.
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
        rowCount >= 1
          ? chrome + HEADER_HEIGHT + rowCount * ROW_HEIGHT
          : null
      );
    };

    update();
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(update);
    observer.observe(container);
    observer.observe(scroller);
    return () => observer.disconnect();
  }, []);

  const getItemKey = useCallback(
    (index: number) => items[index]?.id ?? index,
    [items]
  );

  const rowVirtualizer = useVirtualizer({
    count: items.length,
    getScrollElement: () => parentRef.current,
    estimateSize: () => ROW_HEIGHT,
    scrollMargin: HEADER_HEIGHT,
    overscan: 12,
    getItemKey,
    initialRect: { width: 1000, height: 800 },
  });

  if (items.length === 0) {
    return (
      <EmptyState
        icon={Users}
        title="কোনো আনসার পাওয়া যায়নি"
        description="অনুসন্ধানের ফিল্টার পরিবর্তন করুন অথবা নতুন আনসার নিবন্ধন করুন।"
        action={
          canEdit
            ? {
                label: "নতুন আনসার নিবন্ধন",
                href: "/people?action=new",
                icon: UserPlus,
              }
            : undefined
        }
        secondaryAction={{
          label: "ফাইল থেকে তালিকা আনুন",
          href: "/imports/new",
        }}
      />
    );
  }

  const showStatusColumn = filter === "archived" || filter === "all";
  const allSelected = items.length > 0 && items.every((i) => selectedIds.includes(i.id));
  const totalColumns = (onToggleSelect ? 1 : 0) + 6 + (showStatusColumn ? 1 : 0) + 1;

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
          totalSize - ((virtualRows[virtualRows.length - 1]?.end ?? 0) - HEADER_HEIGHT)
        )
      : 0;

  const stickyHeaderCellClass = cn(
    "sticky top-0 z-20 select-none transition-colors duration-150 ease-out",
    isScrolled ? "bg-muted" : "bg-card"
  );

  return (
    <div
      ref={parentRef}
      onScroll={(e) => {
        const scrolled = e.currentTarget.scrollTop > 2;
        if (scrolled !== isScrolled) {
          setIsScrolled(scrolled);
        }
      }}
      style={{ maxHeight: snappedHeight ?? undefined }}
      className="flex-1 min-h-0 overflow-auto rounded-md border border-border bg-card relative"
    >
      <Table noContainer className="table-fixed min-w-[1000px] w-full border-collapse">
        <TableHeader className="sticky top-0 z-20 bg-card">
          <TableRow className="bg-muted/40 hover:bg-muted/40 h-12">
            {onToggleSelect && (
              <TableHead className={`w-10 p-0 text-center ${stickyHeaderCellClass}`}>
                <div className="flex items-center justify-center">
                  <Checkbox
                    checked={allSelected}
                    onCheckedChange={onToggleSelectAll}
                    aria-label="সকল আনসার নির্বাচন করুন"
                  />
                </div>
              </TableHead>
            )}
            <TableHead className={`w-14 text-center font-semibold ${stickyHeaderCellClass}`}>
              ক্র. নং
            </TableHead>
            <TableHead className={`w-48 text-left font-semibold ${stickyHeaderCellClass}`}>
              নাম
            </TableHead>
            <TableHead className={`w-36 text-center font-semibold ${stickyHeaderCellClass}`}>
              ব্যাজ
            </TableHead>
            <TableHead className={`w-28 text-center font-semibold ${stickyHeaderCellClass}`}>
              ব্যাজ নং
            </TableHead>
            <TableHead className={`w-48 text-left font-semibold ${stickyHeaderCellClass}`}>
              গ্রুপ
            </TableHead>
            <TableHead className={`w-36 text-center font-semibold ${stickyHeaderCellClass}`}>
              মোবাইল নং
            </TableHead>
            {showStatusColumn && (
              <TableHead className={`w-24 text-center font-semibold ${stickyHeaderCellClass}`}>
                অবস্থা
              </TableHead>
            )}
            <TableHead className={`w-16 text-center font-semibold ${stickyHeaderCellClass}`}>
              <span className="sr-only">আরও অপশন</span>
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {paddingTop > 0 && (
            <tr aria-hidden="true">
              <td
                colSpan={totalColumns}
                style={{ height: `${paddingTop}px`, padding: 0, border: 0 }}
              />
            </tr>
          )}
          {virtualRows.map((virtualRow) => {
            const person = items[virtualRow.index];
            if (!person) return null;
            const serialNo =
              (page - 1) * (pageSize >= 5000 ? items.length : pageSize) +
              virtualRow.index +
              1;
            const isArchived = person.status === "archived";
            const isSelected = selectedIds.includes(person.id);
            const isTopRole =
              person.designationCategory === "deputy_head" ||
              person.designationCategory === "assistant_deputy_head";

            return (
              <TableRow
                key={person.id}
                data-index={virtualRow.index}
                onClick={() => onView(person)}
                className={`cursor-pointer transition-colors hover:bg-muted/50 h-[56px] max-h-[56px] box-border ${
                  isArchived ? "opacity-60 bg-muted/20" : ""
                } ${isSelected ? "bg-primary/5" : ""}`}
              >
                {onToggleSelect && (
                  <TableCell
                    className="w-10 p-0 text-center h-[56px]"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <div className="flex items-center justify-center">
                      <Checkbox
                        checked={isSelected}
                        onCheckedChange={() => onToggleSelect(person.id)}
                        aria-label={`${person.fullName} নির্বাচন করুন`}
                      />
                    </div>
                  </TableCell>
                )}

                <TableCell className="w-14 text-center font-mono tabular-nums text-muted-foreground py-2 h-[56px]">
                  {enToBnDigits(serialNo)}
                </TableCell>

                <TableCell className="w-48 font-medium text-foreground py-2 h-[56px]">
                  <div className="flex flex-col truncate leading-tight">
                    <span className="truncate text-sm font-medium">{person.fullName}</span>
                    {person.ansarId && (
                      <span className="font-mono text-[11px] text-muted-foreground uppercase leading-none mt-0.5">
                        {person.ansarId}
                      </span>
                    )}
                  </div>
                </TableCell>

                <TableCell className="w-36 py-2 h-[56px] text-center">
                  <div className="flex items-center justify-center">
                    <Tooltip>
                      <TooltipTrigger
                        render={
                          <span
                            tabIndex={0}
                            className={cn(
                              "inline-flex items-center justify-center rounded px-2.5 py-0.5 text-xs font-semibold cursor-default select-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                              getBadgeColorClass(person.badgeTypeLabel ?? "লাল")
                            )}
                          >
                            {person.badgeTypeLabel ?? "লাল"}
                          </span>
                        }
                      />
                      <TooltipContent side="top" className="text-xs">
                        {person.designationNameBn ?? "আনসার"}
                      </TooltipContent>
                    </Tooltip>
                  </div>
                </TableCell>

                <TableCell
                  className="w-28 text-center font-mono font-semibold p-1 h-[56px]"
                  onClick={(e) => e.stopPropagation()}
                >
                  <InlineEditableCell
                    personId={person.id}
                    field="badgeNoOriginal"
                    value={person.badgeNoOriginal}
                    canEdit={canEdit && !isArchived}
                    align="center"
                    placeholder="—"
                    badgePrefix={departmentPrefix}
                    onSuccess={(newVal) => onBadgeUpdated?.(person.id, newVal)}
                  />
                </TableCell>

                <TableCell className="w-48 py-2 h-[56px] truncate" onClick={(e) => e.stopPropagation()}>
                  {person.activeGroup ? (
                    person.activeGroup.isLeader ? (
                      <span className="text-muted-foreground font-mono">—</span>
                    ) : (
                      <Link
                        href={`/groups/${person.activeGroup.groupId}`}
                        className="inline-flex items-center gap-1.5 hover:underline text-xs text-foreground group max-w-full truncate"
                      >
                        <Users className="h-3.5 w-3.5 text-muted-foreground group-hover:text-primary shrink-0" />
                        <span className="font-medium group-hover:text-primary truncate">
                          {person.activeGroup.leaderName}
                        </span>
                        {person.activeGroup.leaderBadge && (
                          <span className="font-mono text-xs text-muted-foreground shrink-0">
                            ({person.activeGroup.leaderBadge})
                          </span>
                        )}
                        {person.activeGroup.role === "assistant_group_leader" && (
                          <Badge variant="secondary" className="text-[10px] px-1 py-0 h-4 shrink-0">
                            সহকারী
                          </Badge>
                        )}
                      </Link>
                    )
                  ) : isTopRole ? (
                    <span className="text-muted-foreground font-mono">—</span>
                  ) : (
                    <span className="inline-flex items-center text-xs text-muted-foreground bg-muted/60 px-2 py-0.5 rounded-full">
                      গ্রুপ নেই
                    </span>
                  )}
                </TableCell>

                <TableCell className="w-36 text-center font-mono text-sm text-foreground py-2 h-[56px]">
                  {person.phone ? formatBangladeshiPhone(person.phone) : "—"}
                </TableCell>

                {showStatusColumn && (
                  <TableCell className="w-24 text-center py-2 h-[56px]">
                    <Badge
                      variant={isArchived ? "secondary" : "default"}
                      className={
                        isArchived
                          ? "bg-muted text-muted-foreground"
                          : "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-500/20"
                      }
                    >
                      {isArchived ? "আর্কাইভ" : "সক্রিয়"}
                    </Badge>
                  </TableCell>
                )}

                <TableCell
                  className="w-16 text-center py-1 h-[56px]"
                  onClick={(e) => e.stopPropagation()}
                >
                  <DropdownMenu>
                    <DropdownMenuTrigger
                      render={
                        <Button
                          variant="ghost"
                          size="icon-sm"
                          className="h-8 w-8 p-0"
                          aria-label="আরও অপশন"
                        >
                          <MoreHorizontal className="h-4 w-4" />
                        </Button>
                      }
                    />
                    <DropdownMenuContent align="end" className="w-44">
                      <DropdownMenuGroup>
                        <DropdownMenuLabel className="text-xs text-muted-foreground">
                          অপশন
                        </DropdownMenuLabel>
                        <DropdownMenuItem onClick={() => onView(person)}>
                          {canEdit && !isArchived ? (
                            <>
                              <Edit className="h-4 w-4 mr-2" />
                              প্রোফাইল ও সম্পাদনা
                            </>
                          ) : (
                            <>
                              <Eye className="h-4 w-4 mr-2" />
                              বিস্তারিত দেখুন
                            </>
                          )}
                        </DropdownMenuItem>
                        {canArchive && (
                          <>
                            <DropdownMenuSeparator />
                            <DropdownMenuItem
                              onClick={() => onArchive(person)}
                              className={
                                isArchived
                                  ? ""
                                  : "text-destructive focus:text-destructive"
                              }
                            >
                              <Archive className="h-4 w-4 mr-2" />
                              {isArchived ? "সক্রিয় করুন" : "আর্কাইভ"}
                            </DropdownMenuItem>
                          </>
                        )}
                      </DropdownMenuGroup>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </TableCell>
              </TableRow>
            );
          })}
          {paddingBottom > 0 && (
            <tr aria-hidden="true">
              <td
                colSpan={totalColumns}
                style={{ height: `${paddingBottom}px`, padding: 0, border: 0 }}
              />
            </tr>
          )}
        </TableBody>
      </Table>
    </div>
  );
}
