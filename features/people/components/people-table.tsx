"use client";

import { useRef, useCallback, useState, useMemo } from "react";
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
  ContextMenu,
  ContextMenuContent,
  ContextMenuGroup,
  ContextMenuItem,
  ContextMenuLabel,
  ContextMenuSeparator,
  ContextMenuShortcut,
  ContextMenuTrigger,
} from "@/components/ui/context-menu";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { MoreHorizontal, Eye, Edit, Archive, Users, UserPlus, Copy, Phone, Award } from "lucide-react";
import { toast } from "sonner";
import { getBadgeColorClass } from "@/lib/badge-colors";
import { formatBangladeshiPhone } from "@/domain/people/phone";
import type { PersonItem } from "./person-panel";
import { enToBnDigits } from "@/domain/reports/badge-type-mapper";
import { EmptyState } from "@/components/ui/empty-state";
import { InlineEditableCell } from "@/features/reports/components/inline-editable-cell";
import { useI18n } from "@/lib/i18n";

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

const ROW_HEIGHT = 50;
const HEADER_HEIGHT = 44;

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
  const { locale, t } = useI18n();
  const parentRef = useRef<HTMLDivElement>(null);
  const [isScrolled, setIsScrolled] = useState(false);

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

  const selectedSet = useMemo(() => new Set(selectedIds), [selectedIds]);

  if (items.length === 0) {
    return (
      <EmptyState
        icon={Users}
        title={t("common.empty", "কোনো আনসার পাওয়া যায়নি")}
        description={locale === "en" ? "Change search filters or register a new Ansar." : "অনুসন্ধানের ফিল্টার পরিবর্তন করুন অথবা নতুন আনসার নিবন্ধন করুন।"}
        action={
          canEdit
            ? {
                label: t("people.addNew", "নতুন আনসার নিবন্ধন"),
                href: "/people?action=new",
                icon: UserPlus,
              }
            : undefined
        }
        secondaryAction={{
          label: t("nav.importFromFile", "ফাইল থেকে তালিকা আনুন"),
          href: "/imports/new",
        }}
      />
    );
  }

  const showStatusColumn = filter === "archived" || filter === "all";
  const allSelected =
    items.length > 0 &&
    selectedIds.length >= items.length &&
    items.every((i) => selectedSet.has(i.id));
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
      className="flex-1 h-full min-h-[460px] md:min-h-[580px] overflow-auto rounded-md border border-border bg-card relative"
    >
      <Table noContainer className="table-fixed min-w-[1000px] w-full border-collapse">
        <TableHeader className="sticky top-0 z-20 bg-card">
          <TableRow className="bg-muted/40 hover:bg-muted/40 h-11">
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
              {t("people.colSerial", "ক্র. নং")}
            </TableHead>
            <TableHead className={`w-48 text-left font-semibold ${stickyHeaderCellClass}`}>
              {t("people.colName", "নাম")}
            </TableHead>
            <TableHead className={`w-36 text-center font-semibold ${stickyHeaderCellClass}`}>
              {t("designations.badgeType", "ব্যাজ")}
            </TableHead>
            <TableHead className={`w-28 text-center font-semibold ${stickyHeaderCellClass}`}>
              {t("people.colBadgeNo", "ব্যাজ নং")}
            </TableHead>
            <TableHead className={`w-48 text-left font-semibold ${stickyHeaderCellClass}`}>
              {t("people.colGroup", "গ্রুপ")}
            </TableHead>
            <TableHead className={`w-36 text-center font-semibold ${stickyHeaderCellClass}`}>
              {t("people.colPhone", "মোবাইল নং")}
            </TableHead>
            {showStatusColumn && (
              <TableHead className={`w-24 text-center font-semibold ${stickyHeaderCellClass}`}>
                {t("common.status", "অবস্থা")}
              </TableHead>
            )}
            <TableHead className={`w-16 text-center font-semibold ${stickyHeaderCellClass}`}>
              <span className="sr-only">{locale === "en" ? "More options" : "আরও অপশন"}</span>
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
            const isSelected = selectedSet.has(person.id);
            const isTopRole =
              person.designationCategory === "deputy_head" ||
              person.designationCategory === "assistant_deputy_head";

            return (
              <ContextMenu key={person.id}>
                <ContextMenuTrigger
                  render={
                    <TableRow
                      data-index={virtualRow.index}
                      onClick={() => onView(person)}
                      className={`cursor-pointer transition-colors hover:bg-muted/50 h-[50px] max-h-[50px] box-border ${
                        isArchived ? "opacity-60 bg-muted/20" : ""
                      } ${isSelected ? "bg-primary/5" : ""}`}
                    />
                  }
                >
                  {onToggleSelect && (
                    <TableCell
                      className="w-10 p-0 text-center h-[50px]"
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

                <TableCell className="w-14 text-center font-mono tabular-nums text-muted-foreground py-1.5 h-[50px]">
                  {enToBnDigits(serialNo)}
                </TableCell>

                <TableCell className="w-48 font-medium text-foreground py-1.5 h-[50px]">
                  <div className="flex flex-col truncate leading-tight">
                    <span className="truncate text-sm font-medium">{person.fullName}</span>
                    {person.ansarId && (
                      <span className="font-mono text-[11px] text-muted-foreground uppercase leading-none mt-0.5">
                        {person.ansarId}
                      </span>
                    )}
                  </div>
                </TableCell>

                <TableCell className="w-36 py-1.5 h-[50px] text-center">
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
                  className="w-28 text-center font-mono font-semibold p-1 h-[50px]"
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

                <TableCell className="w-48 py-1.5 h-[50px] truncate" onClick={(e) => e.stopPropagation()}>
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
                      {locale === "en" ? "No group" : "গ্রুপ নেই"}
                    </span>
                  )}
                </TableCell>

                <TableCell className="w-36 text-center font-mono tabular-nums text-sm text-foreground py-1.5 h-[50px]">
                  {person.phone ? formatBangladeshiPhone(person.phone) : "—"}
                </TableCell>

                {showStatusColumn && (
                  <TableCell className="w-24 text-center py-1.5 h-[50px]">
                    <Badge
                      variant={isArchived ? "secondary" : "default"}
                      className={
                        isArchived
                          ? "bg-muted text-muted-foreground"
                          : "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-500/20"
                      }
                    >
                      {isArchived ? (locale === "en" ? "Archived" : "আর্কাইভ") : (locale === "en" ? "Active" : "সক্রিয়")}
                    </Badge>
                  </TableCell>
                )}

                <TableCell
                  className="w-16 text-center py-1 h-[50px]"
                  onClick={(e) => e.stopPropagation()}
                >
                  <DropdownMenu>
                    <DropdownMenuTrigger
                      render={
                        <Button
                          variant="ghost"
                          size="icon-sm"
                          className="h-8 w-8 p-0"
                          aria-label={locale === "en" ? "More options" : "আরও অপশন"}
                        >
                          <MoreHorizontal className="h-4 w-4" />
                        </Button>
                      }
                    />
                    <DropdownMenuContent align="end" className="w-44">
                      <DropdownMenuGroup>
                        <DropdownMenuLabel className="text-xs text-muted-foreground">
                          {locale === "en" ? "Options" : "অপশন"}
                        </DropdownMenuLabel>
                        <DropdownMenuItem onClick={() => onView(person)}>
                          {canEdit && !isArchived ? (
                            <>
                              <Edit className="h-4 w-4 mr-2" />
                              {locale === "en" ? "Profile & Edit" : "প্রোফাইল ও সম্পাদনা"}
                            </>
                          ) : (
                            <>
                              <Eye className="h-4 w-4 mr-2" />
                              {locale === "en" ? "View Details" : "বিস্তারিত দেখুন"}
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
                              {isArchived ? (locale === "en" ? "Restore" : "সক্রিয় করুন") : (locale === "en" ? "Archive" : "আর্কাইভ")}
                            </DropdownMenuItem>
                          </>
                        )}
                      </DropdownMenuGroup>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </TableCell>
              </ContextMenuTrigger>

              <ContextMenuContent className="w-56 text-xs">
                <ContextMenuGroup>
                  <ContextMenuLabel className="truncate max-w-[200px]">
                    {person.fullName}
                  </ContextMenuLabel>
                  <ContextMenuItem
                    onClick={() => onView(person)}
                    className="cursor-pointer gap-2"
                  >
                    <Eye className="size-3.5 text-muted-foreground" />
                    <span>{t("common.viewDetails", "বিস্তারিত ডসিয়ার দেখুন")}</span>
                    <ContextMenuShortcut>Enter</ContextMenuShortcut>
                  </ContextMenuItem>

                  {canEdit && !isArchived && (
                    <ContextMenuItem
                      onClick={() => onEdit(person)}
                      className="cursor-pointer gap-2"
                    >
                      <Edit className="size-3.5 text-muted-foreground" />
                      <span>{t("common.edit", "তথ্য সম্পাদনা করুন")}</span>
                    </ContextMenuItem>
                  )}
                </ContextMenuGroup>

                <ContextMenuSeparator />

                <ContextMenuGroup>
                  {person.ansarId && (
                    <ContextMenuItem
                      onClick={() => {
                        navigator.clipboard.writeText(person.ansarId!);
                        toast.success(`আইডি নং কপি করা হয়েছে (${person.ansarId})`);
                      }}
                      className="cursor-pointer gap-2"
                    >
                      <Copy className="size-3.5 text-muted-foreground" />
                      <span>আইডি নম্বর কপি</span>
                    </ContextMenuItem>
                  )}

                  {person.badgeNoOriginal && (
                    <ContextMenuItem
                      onClick={() => {
                        navigator.clipboard.writeText(person.badgeNoOriginal!);
                        toast.success(`ব্যাজ নং কপি করা হয়েছে (${person.badgeNoOriginal})`);
                      }}
                      className="cursor-pointer gap-2"
                    >
                      <Award className="size-3.5 text-muted-foreground" />
                      <span>ব্যাজ নম্বর কপি</span>
                    </ContextMenuItem>
                  )}

                  {person.phone && (
                    <ContextMenuItem
                      onClick={() => {
                        navigator.clipboard.writeText(person.phone!);
                        toast.success(`মোবাইল নম্বর কপি করা হয়েছে (${person.phone})`);
                      }}
                      className="cursor-pointer gap-2"
                    >
                      <Phone className="size-3.5 text-muted-foreground" />
                      <span>মোবাইল নম্বর কপি</span>
                    </ContextMenuItem>
                  )}
                </ContextMenuGroup>

                {person.activeGroup && !person.activeGroup.isLeader && (
                  <>
                    <ContextMenuSeparator />
                    <ContextMenuGroup>
                      <ContextMenuItem
                        render={
                          <Link
                            href={`/groups/${person.activeGroup.groupId}`}
                            className="flex items-center gap-2 cursor-pointer w-full"
                          />
                        }
                      >
                        <Users className="size-3.5 text-muted-foreground shrink-0" />
                        <span className="truncate">গ্রুপ রস্টার ({person.activeGroup.leaderName})</span>
                      </ContextMenuItem>
                    </ContextMenuGroup>
                  </>
                )}

                {canArchive && (
                  <>
                    <ContextMenuSeparator />
                    <ContextMenuGroup>
                      <ContextMenuItem
                        variant="destructive"
                        onClick={() => onArchive(person)}
                        className="cursor-pointer gap-2"
                      >
                        <Archive className="size-3.5" />
                        <span>
                          {isArchived
                            ? t("common.restore", "পুনরুদ্ধার করুন")
                            : t("common.archive", "আর্কাইভ করুন")}
                        </span>
                      </ContextMenuItem>
                    </ContextMenuGroup>
                  </>
                )}
              </ContextMenuContent>
            </ContextMenu>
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
