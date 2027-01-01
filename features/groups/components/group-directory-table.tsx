"use client";

import { useState, useEffect, useTransition, useRef, useCallback, useMemo } from "react";
import { useRouter } from "next/navigation";
import { useVirtualizer } from "@tanstack/react-virtual";

import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import {
  SearchIcon,
  LayersIcon,
  AddIcon,
  GripVerticalIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  CloseIcon,
  WarningIcon,
  FilePdfIcon,
  SpreadsheetIcon,
  CopyIcon,
  PhoneIcon,
  MembersIcon,
  ExternalLinkIcon,
  ArrowUpIcon,
  ArrowDownIcon,
  SortIcon,
  PrinterIcon,
} from "@/lib/icons";
import { printReportFile } from "@/features/reports/lib/print-report";
import {
  SortableContext,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
  useSortable,
  arrayMove,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import {
  restrictToVerticalAxis,
  restrictToWindowEdges,
} from "@dnd-kit/modifiers";
import { cn } from "@/lib/utils";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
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

import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { toast } from "sonner";
import { EmptyState } from "@/components/ui/empty-state";
import { enToBnDigits } from "@/domain/reports/badge-type-mapper";
import { compareBadgeNumbers, computeBadgeSortKey } from "@/domain/people/badge-sorter";
import { reorderGroupsAction } from "../actions/group-actions";
import { getGroupIssues } from "../lib/group-issues";
import type { GroupListItem } from "../services/group-service";
import { useI18n } from "@/lib/i18n";
import { InlineEditableCell } from "@/features/reports/components/inline-editable-cell";

export interface GroupDirectoryTableProps {
  groups: GroupListItem[];
  initialFilter?: string;
  canManage?: boolean;
  canCreate?: boolean;
  canEditBadge?: boolean;
  departmentBadgePrefix?: string;
}

const FILTER_CHIPS = [
  { key: "all", label: "সব" },
  { key: "has-issues", label: "সমস্যা আছে" },
  { key: "needs-assistant", label: "সহকারী প্রয়োজন" },
  { key: "missing-badges", label: "ব্যাজ বাকি" },
  { key: "empty", label: "আনসার নেই" },
] as const;

const ROW_HEIGHT = 52;
const HEADER_HEIGHT = 44;

interface SortableGroupRowProps {
  group: GroupListItem;
  index: number;
  canManage: boolean;
  canEditBadge?: boolean;
  departmentBadgePrefix?: string;
  isReorderActive: boolean;
  onNavigate: (groupId: string) => void;
  onBadgeUpdated?: (leaderId: string, newBadge: string | null) => void;
}

function SortableGroupRow({
  group,
  index,
  canManage,
  canEditBadge = false,
  departmentBadgePrefix,
  isReorderActive,
  onNavigate,
  onBadgeUpdated,
}: SortableGroupRowProps) {
  const { locale, t } = useI18n();
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({
    id: group.id,
    disabled: !isReorderActive,
  });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    zIndex: isDragging ? 50 : undefined,
    position: (isDragging ? "relative" : undefined) as
      | "relative"
      | undefined,
    backgroundColor: isDragging ? "var(--muted)" : undefined,
  };

  const hasAssistant = Boolean(group.assistantLeader);
  const issueSummary = getGroupIssues(group);
  const hasIssues = issueSummary.hasIssues;
  const issueTooltip = locale === "en" ? issueSummary.tooltipEn : issueSummary.tooltipBn;

  return (
    <ContextMenu>
      <ContextMenuTrigger
        render={
          <TableRow
            ref={setNodeRef}
            style={style}
            role="link"
            tabIndex={0}
            onClick={() => onNavigate(group.id)}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                onNavigate(group.id);
              }
            }}
            className={`group transition-colors cursor-pointer select-none h-[52px] max-h-[52px] box-border ${
              isDragging
                ? "bg-muted [&>td]:bg-muted border-y-2 border-primary [&>td]:border-y-2 [&>td]:border-primary shadow-lg font-medium opacity-95"
                : "hover:bg-muted/50"
            }`}
          />
        }
      >
        {/* 1. Drag Grip + Serial No. */}
      <TableCell
        className={cn(
          "w-14 text-center px-2 py-1.5 h-[52px] border-l-2",
          !isDragging && hasIssues
            ? "border-l-[var(--status-warning)]"
            : "border-l-transparent"
        )}
      >
        <div className="flex items-center justify-center gap-1.5">
          {canManage && (
            <>
              {isReorderActive ? (
                <button
                  type="button"
                  {...attributes}
                  {...listeners}
                  onClick={(e) => e.stopPropagation()}
                  aria-label={`গ্রুপের ক্রম পরিবর্তন করুন: ${group.leader.fullName}`}
                  className="inline-flex items-center justify-center p-1 rounded text-muted-foreground/60 hover:text-foreground cursor-grab active:cursor-grabbing hover:bg-muted/80 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring transition-colors"
                >
                  <GripVerticalIcon className="h-4 w-4" />
                </button>
              ) : (
                <Tooltip>
                  <TooltipTrigger
                    render={
                      <span
                        className="inline-flex items-center justify-center p-1 rounded text-muted-foreground/30 cursor-not-allowed"
                        aria-label="ফিল্টার বা সার্চ সক্রিয় থাকলে পুনর্বিন্যাস বন্ধ থাকে"
                      >
                        <GripVerticalIcon className="h-4 w-4" />
                      </span>
                    }
                  />
                  <TooltipContent side="right">
                    ফিল্টার বা সার্চ সক্রিয় থাকলে পুনর্বিন্যাস নিষ্ক্রিয় থাকে
                  </TooltipContent>
                </Tooltip>
              )}
            </>
          )}
          <span className="font-mono text-xs text-muted-foreground tabular-nums">
            {enToBnDigits(index + 1)}
          </span>
        </div>
      </TableCell>

      {/* 2. Group Leader Info */}
      <TableCell className="py-1.5 h-[52px]">
        <div className="flex flex-col gap-0.5 leading-tight">
          <div className="flex items-center gap-1.5 min-w-0">
            <span className="font-semibold text-sm text-foreground group-hover:text-primary transition-colors truncate">
              {group.leader.fullName}
            </span>
            {hasIssues && (
              <Tooltip>
                <TooltipTrigger
                  render={
                    <span
                      onClick={(e) => e.stopPropagation()}
                      aria-label={
                        locale === "en"
                          ? `Issues: ${issueTooltip}`
                          : `সমস্যা: ${issueTooltip}`
                      }
                      className="inline-flex items-center justify-center shrink-0 text-[var(--status-warning)]"
                    >
                      <WarningIcon className="size-3.5" aria-hidden="true" />
                    </span>
                  }
                />
                <TooltipContent side="top" className="text-xs max-w-64">
                  {issueTooltip}
                </TooltipContent>
              </Tooltip>
            )}
          </div>
          <div className="flex items-center gap-2 text-xs text-muted-foreground font-mono">
            {group.leader.phone && (
              <span>{group.leader.phone}</span>
            )}
            {group.leader.phone && group.leader.ansarId && (
              <span>•</span>
            )}
            {group.leader.ansarId && (
              <span className="uppercase text-xs">{group.leader.ansarId}</span>
            )}
          </div>
        </div>
      </TableCell>

      {/* 3. Group Leader Badge Number */}
      <TableCell
        className="w-28 sm:w-32 text-center font-mono font-semibold p-1 h-[52px]"
        onClick={(e) => e.stopPropagation()}
      >
        <InlineEditableCell
          personId={group.leader.id}
          field="badgeNoOriginal"
          value={group.leader.badgeNoOriginal}
          canEdit={canEditBadge}
          align="center"
          placeholder="—"
          badgePrefix={departmentBadgePrefix}
          onSuccess={(newVal) => onBadgeUpdated?.(group.leader.id, newVal)}
        />
      </TableCell>

      {/* 4. Assistant Leader Info */}
      <TableCell className="py-1.5 h-[52px]">
        {hasAssistant && group.assistantLeader ? (
          <div className="flex flex-col gap-0.5 leading-tight">
            <div className="flex items-center gap-2">
              <span className="text-sm font-medium text-foreground truncate">
                {group.assistantLeader.fullName}
              </span>
              {group.assistantLeader.badgeNoOriginal && (
                <Badge
                  variant="outline"
                  className="font-mono text-xs px-1.5 py-0 text-muted-foreground shrink-0"
                >
                  {group.assistantLeader.badgeNoOriginal}
                </Badge>
              )}
            </div>
            {group.assistantLeader.phone && (
              <span className="font-mono text-xs text-muted-foreground">
                {group.assistantLeader.phone}
              </span>
            )}
          </div>
        ) : (
          <span className="inline-flex items-center text-xs text-[var(--status-warning)] bg-[var(--status-warning-bg)] px-2 py-0.5 rounded-md border border-[var(--status-warning-border)]">
            নিযুক্ত নেই
          </span>
        )}
      </TableCell>

      {/* 4. Members Count & Missing Badges Metric */}
      <TableCell className="text-center py-1.5 h-[52px]">
        <div className="flex items-center justify-center gap-1.5 flex-wrap">
          <Badge
            variant="outline"
            className={cn(
              "font-mono text-xs tabular-nums px-2 py-0.5",
              group.memberCount === 0 &&
                "bg-[var(--status-warning-bg)] text-[var(--status-warning)] border-[var(--status-warning-border)]"
            )}
          >
            {enToBnDigits(group.memberCount)} জন
          </Badge>
          {group.missingBadgeCount > 0 && (
            <span className="text-xs font-medium text-[var(--status-warning)] bg-[var(--status-warning-bg)] px-1.5 py-0.5 rounded-md border border-[var(--status-warning-border)] whitespace-nowrap">
              {enToBnDigits(group.missingBadgeCount)} বাকি
            </span>
          )}
        </div>
      </TableCell>

      {/* 5. Navigation Affordance Chevron */}
      <TableCell className="w-10 text-right pr-4 py-1.5 h-[52px]">
        <ChevronRightIcon className="h-4 w-4 text-muted-foreground/60 group-hover:text-foreground group-hover:translate-x-0.5 transition-[color,transform] duration-150 inline-block" />
      </TableCell>
      </ContextMenuTrigger>

      <ContextMenuContent className="w-56 text-xs">
        <ContextMenuGroup>
          <ContextMenuLabel className="truncate max-w-[200px]">
            {locale === "en" ? `Group: ${group.leader.fullName}` : `গ্রুপ: ${group.leader.fullName}`}
          </ContextMenuLabel>
          <ContextMenuItem
            onClick={() => onNavigate(group.id)}
            className="cursor-pointer gap-2"
          >
            <MembersIcon className="size-3.5 text-muted-foreground" />
            <span>{locale === "en" ? "Open Group Roster" : "গ্রুপের রস্টার খুলুন"}</span>
            <ContextMenuShortcut>Enter</ContextMenuShortcut>
          </ContextMenuItem>
        </ContextMenuGroup>

        <ContextMenuSeparator />

        <ContextMenuGroup>
          <ContextMenuItem
            onClick={() => {
              void printReportFile(
                `/api/reports/groups/${group.id}/pdf`,
                {},
                locale === "en" ? "Group Roster PDF" : "গ্রুপ PDF"
              );
            }}
            className="cursor-pointer gap-2"
          >
            <PrinterIcon className="size-3.5 text-muted-foreground shrink-0" />
            <span>{locale === "en" ? "Print Group Roster" : "গ্রুপ তালিকা প্রিন্ট"}</span>
          </ContextMenuItem>

          <ContextMenuItem
            onClick={() => {
              window.open(`/api/reports/groups/${group.id}/pdf`, "_blank");
            }}
            className="cursor-pointer gap-2"
          >
            <FilePdfIcon className="size-3.5 text-[var(--status-danger)] shrink-0" />
            <span>{locale === "en" ? "Download Group PDF" : "গ্রুপের পিডিএফ ডাউনলোড"}</span>
          </ContextMenuItem>

          <ContextMenuItem
            onClick={() => {
              window.open(`/api/reports/groups/${group.id}/xlsx`, "_blank");
            }}
            className="cursor-pointer gap-2"
          >
            <SpreadsheetIcon className="size-3.5 text-[var(--status-success)] shrink-0" />
            <span>{locale === "en" ? "Download Group Excel" : "গ্রুপের এক্সেল ডাউনলোড"}</span>
          </ContextMenuItem>
        </ContextMenuGroup>

        <ContextMenuSeparator />

        <ContextMenuGroup>
          {group.leader.ansarId && (
            <ContextMenuItem
              onClick={() => {
                navigator.clipboard.writeText(group.leader.ansarId!);
                toast.success(
                  locale === "en"
                    ? `Copied Leader ID (${group.leader.ansarId})`
                    : `লিডারের আইডি কপি করা হয়েছে (${group.leader.ansarId})`
                );
              }}
              className="cursor-pointer gap-2"
            >
              <CopyIcon className="size-3.5 text-muted-foreground" />
              <span>{locale === "en" ? "Copy Leader Ansar ID" : "লিডারের আইডি কপি"}</span>
            </ContextMenuItem>
          )}

          {group.leader.phone && (
            <ContextMenuItem
              onClick={() => {
                navigator.clipboard.writeText(group.leader.phone!);
                toast.success(
                  locale === "en"
                    ? `Copied Leader Mobile (${group.leader.phone})`
                    : `লিডারের মোবাইল কপি করা হয়েছে (${group.leader.phone})`
                );
              }}
              className="cursor-pointer gap-2"
            >
              <PhoneIcon className="size-3.5 text-muted-foreground" />
              <span>{locale === "en" ? "Copy Leader Mobile" : "লিডারের মোবাইল কপি"}</span>
            </ContextMenuItem>
          )}
        </ContextMenuGroup>
      </ContextMenuContent>
    </ContextMenu>
  );
}

type GroupSortMode = "badge-asc" | "badge-desc" | "custom";

export function GroupDirectoryTable({
  groups,
  initialFilter = "all",
  canManage = true,
  canCreate = true,
  canEditBadge = false,
  departmentBadgePrefix = "১৬/",
}: GroupDirectoryTableProps) {
  const router = useRouter();
  const { locale, t } = useI18n();
  const [, startTransition] = useTransition();

  const [tableGroups, setTableGroups] = useState<GroupListItem[]>(groups);
  const [isScrolled, setIsScrolled] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [sortMode, setSortMode] = useState<GroupSortMode>("badge-asc");
  const [filterChip, setFilterChip] = useState<string>(
    FILTER_CHIPS.some((c) => c.key === initialFilter) ? initialFilter : "all"
  );

  const handleBadgeUpdated = useCallback(
    (leaderId: string, newBadge: string | null) => {
      setTableGroups((prev) =>
        prev.map((g) => {
          if (g.leader.id === leaderId) {
            return {
              ...g,
              leader: {
                ...g.leader,
                badgeNoOriginal: newBadge,
                badgeSortKey: computeBadgeSortKey(newBadge),
              },
            };
          }
          return g;
        })
      );
    },
    []
  );

  // Client-side pagination state
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(50);

  // Synchronize local state with props when data changes
  useEffect(() => {
    setTableGroups(groups);
  }, [groups]);

  // Restore persisted group filter when URL has no explicit filter
  useEffect(() => {
    if (initialFilter && initialFilter !== "all") return;
    try {
      const saved = window.localStorage.getItem("cpds-groups-filter");
      if (
        saved === "has-issues" ||
        saved === "needs-assistant" ||
        saved === "missing-badges" ||
        saved === "empty"
      ) {
        setFilterChip(saved);
      }
    } catch {
      // Ignore storage errors
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Sync URL & localStorage when filter changes
  useEffect(() => {
    const params = new URLSearchParams();
    if (filterChip && filterChip !== "all") {
      params.set("filter", filterChip);
    }
    const query = params.toString();
    const nextUrl = query ? `/groups?${query}` : "/groups";
    if (typeof window !== "undefined") {
      window.history.replaceState(null, "", nextUrl);
      try {
        window.localStorage.setItem("cpds-groups-filter", filterChip);
      } catch {
        // Ignore storage errors
      }
    }
  }, [filterChip]);

  // Reset page to 1 whenever filters change
  const handleFilterChange = (chipKey: string) => {
    setFilterChip(chipKey);
    setPage(1);
  };

  const handleSearchChange = (term: string) => {
    setSearchTerm(term);
    setPage(1);
  };

  const handleCycleBadgeSort = () => {
    setSortMode((prev) =>
      prev === "badge-asc" ? "badge-desc" : prev === "badge-desc" ? "custom" : "badge-asc"
    );
    setPage(1);
  };

  // Metric counts derived from local tableGroups
  const allCount = tableGroups.length;
  const issuesCount = tableGroups.filter(
    (g) => getGroupIssues(g).hasIssues
  ).length;
  const needingAssistantCount = tableGroups.filter(
    (g) => !g.assistantLeader
  ).length;
  const missingBadgesGroupCount = tableGroups.filter(
    (g) => g.missingBadgeCount > 0
  ).length;
  const emptyCount = tableGroups.filter((g) => g.memberCount === 0).length;

  // Filter conditions
  const isFilterActive = filterChip !== "all" || Boolean(searchTerm.trim());
  const isReorderActive = canManage && !isFilterActive && tableGroups.length > 1;

  const filteredGroups = useMemo(() => {
    const filtered = tableGroups.filter((g) => {
      // 1. Filter chip condition
      if (filterChip === "has-issues" && !getGroupIssues(g).hasIssues) {
        return false;
      }
      if (filterChip === "needs-assistant" && g.assistantLeader) {
        return false;
      }
      if (filterChip === "missing-badges" && g.missingBadgeCount === 0) {
        return false;
      }
      if (filterChip === "empty" && g.memberCount > 0) {
        return false;
      }

      // 2. SearchIcon term condition
      if (!searchTerm.trim()) return true;
      const term = searchTerm.toLowerCase();

      const leaderMatch =
        g.leader.fullName.toLowerCase().includes(term) ||
        (g.leader.ansarId && g.leader.ansarId.toLowerCase().includes(term)) ||
        (g.leader.badgeNoOriginal &&
          g.leader.badgeNoOriginal.toLowerCase().includes(term)) ||
        (g.leader.phone && g.leader.phone.includes(term));

      const assistantMatch = Boolean(
        g.assistantLeader &&
          (g.assistantLeader.fullName.toLowerCase().includes(term) ||
            (g.assistantLeader.badgeNoOriginal &&
              g.assistantLeader.badgeNoOriginal.toLowerCase().includes(term)))
      );

      const slugMatch = g.computedExportSlug.toLowerCase().includes(term);

      return leaderMatch || assistantMatch || slugMatch;
    });

    if (sortMode === "custom") {
      return filtered;
    }

    return [...filtered].sort((a, b) => {
      const aEmpty = !a.leader.badgeNoOriginal?.trim();
      const bEmpty = !b.leader.badgeNoOriginal?.trim();
      if (aEmpty && bEmpty) return a.sortOrder - b.sortOrder;
      if (aEmpty) return 1;
      if (bEmpty) return -1;

      const cmp = compareBadgeNumbers(
        a.leader.badgeNoOriginal,
        b.leader.badgeNoOriginal
      );
      if (cmp !== 0) {
        return sortMode === "badge-desc" ? -cmp : cmp;
      }
      return a.sortOrder - b.sortOrder;
    });
  }, [tableGroups, filterChip, searchTerm, sortMode]);

  // Derived pagination variables
  const total = filteredGroups.length;
  const effectivePageSize = pageSize >= 5000 ? Math.max(1, total) : pageSize;
  const totalPages = Math.ceil(total / effectivePageSize) || 1;

  const paginatedGroups = useMemo(() => {
    if (pageSize >= 5000) return filteredGroups;
    const start = (page - 1) * pageSize;
    return filteredGroups.slice(start, start + pageSize);
  }, [filteredGroups, page, pageSize]);

  // TanStack Virtualizer setup with strict fixed row height and table header scrollMargin
  const parentRef = useRef<HTMLDivElement>(null);

  const getItemKey = useCallback(
    (idx: number) => paginatedGroups[idx]?.id ?? idx,
    [paginatedGroups]
  );

  const rowVirtualizer = useVirtualizer({
    count: paginatedGroups.length,
    getScrollElement: () => parentRef.current,
    estimateSize: () => ROW_HEIGHT,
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
          totalSize - ((virtualRows[virtualRows.length - 1]?.end ?? 0) - HEADER_HEIGHT)
        )
      : 0;

  // dnd-kit sensors
  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 5,
      },
    }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  // Drag End Handler
  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (!over || active.id === over.id) return;

    const oldIndexInPage = paginatedGroups.findIndex((g) => g.id === active.id);
    const newIndexInPage = paginatedGroups.findIndex((g) => g.id === over.id);
    if (oldIndexInPage === -1 || newIndexInPage === -1) return;

    const baseList = sortMode === "custom" ? tableGroups : filteredGroups;
    const oldIndexGlobal = baseList.findIndex((g) => g.id === active.id);
    const newIndexGlobal = baseList.findIndex((g) => g.id === over.id);
    if (oldIndexGlobal === -1 || newIndexGlobal === -1) return;

    const previousOrder = tableGroups;
    const previousSortMode = sortMode;
    const newOrder = arrayMove(baseList, oldIndexGlobal, newIndexGlobal);
    setSortMode("custom");
    setTableGroups(newOrder);

    startTransition(async () => {
      const res = await reorderGroupsAction({
        orderedGroupIds: newOrder.map((g) => g.id),
      });

      if (res.success) {
        toast.success("গ্রুপের নতুন ক্রম সংরক্ষিত হয়েছে");
      } else {
        setTableGroups(previousOrder);
        setSortMode(previousSortMode);
        toast.error(res.error || "গ্রুপের ক্রম সাজাতে ব্যর্থ হয়েছে");
      }
    });
  };

  const handleNavigate = (groupId: string) => {
    router.push(`/groups/${groupId}`);
  };

  const stickyHeaderCellClass = cn(
    "sticky top-0 z-20 select-none transition-colors duration-150 ease-out",
    isScrolled ? "bg-muted" : "bg-card"
  );

  return (
    <TooltipProvider delay={200}>
      <div className="flex-1 flex flex-col min-h-0 relative">
        {/* Fused Command Toolbar */}
        <div className="command-sheet-toolbar shrink-0 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          {/* SearchIcon Input with Clear Button */}
          <div className="relative flex-1 max-w-sm">
            <SearchIcon className="absolute left-2.5 top-1/2 -translate-y-1/2 size-3.5 text-muted-foreground pointer-events-none" />
            <Input
              data-page-search="primary"
              aria-keyshortcuts="Control+F"
              placeholder={locale === "en" ? "Search by leader, assistant, or badge..." : "লিডার, সহকারী বা ব্যাজ দিয়ে খুঁজুন..."}
              value={searchTerm}
              onChange={(e) => handleSearchChange(e.target.value)}
              className="pl-8 pr-7 h-8 bg-card text-base sm:text-xs"
            />
            {searchTerm && (
              <button
                type="button"
                onClick={() => handleSearchChange("")}
                className="absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground p-0.5"
                aria-label={locale === "en" ? "Clear search" : "সার্চ ফিল্টার মুছে ফেলুন"}
              >
                <CloseIcon className="size-3.5" />
              </button>
            )}
          </div>

          {/* Unified Compact Filter Tabs with Inline Dynamic Counts */}
          <div className="flex items-center gap-1 overflow-x-auto pb-0.5 sm:pb-0">
            {FILTER_CHIPS.map((chip) => {
              const count =
                chip.key === "all"
                  ? allCount
                  : chip.key === "has-issues"
                  ? issuesCount
                  : chip.key === "needs-assistant"
                  ? needingAssistantCount
                  : chip.key === "missing-badges"
                  ? missingBadgesGroupCount
                  : emptyCount;

              const isSelected = filterChip === chip.key;
              const chipTitle =
                locale === "en"
                  ? chip.key === "all"
                    ? "All"
                    : chip.key === "has-issues"
                    ? "Has Issues"
                    : chip.key === "needs-assistant"
                    ? "Needs Asst."
                    : chip.key === "missing-badges"
                    ? "Missing Badges"
                    : "Empty"
                  : chip.label;

              const isWarningChip = chip.key !== "all" && count > 0;

              return (
                <Button
                  key={chip.key}
                  variant={isSelected ? "secondary" : "outline"}
                  size="xs"
                  onClick={() => handleFilterChange(chip.key)}
                  className={cn(
                    "h-7 px-2 gap-1.5 shrink-0",
                    isSelected
                      ? "border-foreground/25 bg-card text-foreground font-semibold"
                      : "bg-transparent text-muted-foreground hover:text-foreground font-normal"
                  )}
                >
                  <span>{chipTitle}</span>
                  <span
                    className={cn(
                      "font-mono tabular-nums text-[11px] px-1 py-0 rounded-[3px] leading-snug",
                      isSelected
                        ? "bg-muted text-foreground font-semibold"
                        : isWarningChip
                        ? "bg-[var(--status-warning-bg)] text-[var(--status-warning)] border border-[var(--status-warning-border)] font-semibold"
                        : "bg-muted/70 text-muted-foreground font-normal"
                    )}
                  >
                    {locale === "en" ? count : enToBnDigits(count)}
                  </span>
                </Button>
              );
            })}
          </div>
        </div>

        {/* Flush Directory Table Area with Virtual Scrolling */}
        <Card className="border-0 rounded-none shadow-none overflow-hidden flex-1 min-h-[440px] md:min-h-[540px] flex flex-col bg-card">
          <CardContent className="p-0 flex-1 min-h-0 flex flex-col">
            <div
              ref={parentRef}
              onScroll={(e) => {
                const scrolled = e.currentTarget.scrollTop > 2;
                if (scrolled !== isScrolled) {
                  setIsScrolled(scrolled);
                }
              }}
              className="flex-1 min-h-0 overflow-auto relative"
            >
              <DndContext
                id="group-directory-dnd"
                sensors={sensors}
                collisionDetection={closestCenter}
                modifiers={[restrictToVerticalAxis, restrictToWindowEdges]}
                onDragEnd={handleDragEnd}
              >
                <Table noContainer className="table-fixed min-w-[768px] w-full border-collapse">
                  <TableHeader className="sticky top-0 z-20 bg-muted">
                    <TableRow className="hover:bg-transparent">
                      <TableHead className={`w-14 text-center text-xs font-medium ${stickyHeaderCellClass}`}>
                        {locale === "en" ? "Sl." : "ক্র."}
                      </TableHead>
                      <TableHead className={`text-xs font-medium ${stickyHeaderCellClass}`}>
                        {locale === "en" ? "Group Leader" : "গ্রুপ লিডার"}
                      </TableHead>
                      <TableHead
                        aria-sort={
                          sortMode === "badge-asc"
                            ? "ascending"
                            : sortMode === "badge-desc"
                            ? "descending"
                            : "none"
                        }
                        className={`w-28 sm:w-32 text-center text-xs font-medium ${stickyHeaderCellClass}`}
                      >
                        <button
                          type="button"
                          onClick={handleCycleBadgeSort}
                          className="inline-flex items-center justify-center gap-1 rounded-sm px-1.5 py-0.5 text-xs font-medium transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                          aria-label={
                            locale === "en"
                              ? sortMode === "badge-asc"
                                ? "Sorted by badge number ascending. Click for descending."
                                : sortMode === "badge-desc"
                                ? "Sorted by badge number descending. Click for custom order."
                                : "Custom order. Click to sort by badge number ascending."
                              : sortMode === "badge-asc"
                              ? "ব্যাজ নম্বর ঊর্ধ্বক্রমে সাজানো। নিম্নক্রমে সাজাতে ক্লিক করুন।"
                              : sortMode === "badge-desc"
                              ? "ব্যাজ নম্বর নিম্নক্রমে সাজানো। কাস্টম ক্রমের জন্য ক্লিক করুন।"
                              : "কাস্টম ক্রম। ব্যাজ নম্বর ঊর্ধ্বক্রমে সাজাতে ক্লিক করুন।"
                          }
                          title={
                            locale === "en"
                              ? sortMode === "badge-asc"
                                ? "Badge sort: Ascending"
                                : sortMode === "badge-desc"
                                ? "Badge sort: Descending"
                                : "Order: Custom (drag & drop)"
                              : sortMode === "badge-asc"
                              ? "ব্যাজ ক্রম: ছোট থেকে বড়"
                              : sortMode === "badge-desc"
                              ? "ব্যাজ ক্রম: বড় থেকে ছোট"
                              : "ক্রম: কাস্টম (টেনে সাজান)"
                          }
                        >
                          <span>{locale === "en" ? "Badge No." : "ব্যাজ নং"}</span>
                          {sortMode === "badge-asc" ? (
                            <ArrowUpIcon className="size-3 text-foreground" aria-hidden="true" />
                          ) : sortMode === "badge-desc" ? (
                            <ArrowDownIcon className="size-3 text-foreground" aria-hidden="true" />
                          ) : (
                            <SortIcon className="size-3 text-muted-foreground" aria-hidden="true" />
                          )}
                        </button>
                      </TableHead>
                      <TableHead className={`text-xs font-medium ${stickyHeaderCellClass}`}>
                        {locale === "en" ? "Asst. Leader" : "সহকারী লিডার"}
                      </TableHead>
                      <TableHead className={`text-center text-xs font-medium ${stickyHeaderCellClass}`}>
                        {locale === "en" ? "Member Count" : "আনসার সংখ্যা"}
                      </TableHead>
                      <TableHead className={`w-10 pr-4 text-right ${stickyHeaderCellClass}`}>
                        <span className="sr-only">{locale === "en" ? "Details" : "বিস্তারিত"}</span>
                      </TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredGroups.length === 0 ? (
                      <TableRow className="hover:bg-transparent border-0">
                        <TableCell
                          colSpan={6}
                          className="border-0 p-0 text-center align-middle text-muted-foreground"
                        >
                          <EmptyState
                            icon={LayersIcon}
                            title={locale === "en" ? "No groups found" : "কোনো গ্রুপ পাওয়া যায়নি"}
                            description={
                              filterChip === "all" && !searchTerm
                                ? locale === "en"
                                  ? "No groups have been created yet. Create the first group."
                                  : "এখনো কোনো গ্রুপ তৈরি করা হয়নি। প্রথম গ্রুপ তৈরি করুন।"
                                : locale === "en"
                                ? "No groups matched your search or filters."
                                : "নির্বাচিত অনুসন্ধানে কোনো গ্রুপ পাওয়া যায়নি।"
                            }
                            action={
                              canCreate
                                ? {
                                    label: locale === "en" ? "Create New Group" : "নতুন গ্রুপ তৈরি করুন",
                                    onClick: () => {
                                      window.dispatchEvent(new CustomEvent("open-create-group-dialog"));
                                    },
                                    icon: AddIcon,
                                  }
                                : undefined
                            }
                            secondaryAction={
                              isFilterActive
                                ? {
                                    label: locale === "en" ? "Clear Filters" : "ফিল্টার মুছে ফেলুন",
                                    onClick: () => {
                                      setFilterChip("all");
                                      setSearchTerm("");
                                      setPage(1);
                                    },
                                  }
                                : undefined
                            }
                            className="border-0 rounded-none bg-transparent shadow-none py-10"
                          />
                        </TableCell>
                      </TableRow>
                    ) : (
                      <SortableContext
                        items={paginatedGroups.map((g) => g.id)}
                        strategy={verticalListSortingStrategy}
                      >
                        {paddingTop > 0 && (
                          <tr aria-hidden="true">
                            <td
                              colSpan={6}
                              style={{
                                height: `${paddingTop}px`,
                                padding: 0,
                                border: 0,
                              }}
                            />
                          </tr>
                        )}
                        {virtualRows.map((virtualRow) => {
                          const group = paginatedGroups[virtualRow.index];
                          if (!group) return null;
                          const globalIndex =
                            (page - 1) * effectivePageSize + virtualRow.index;
                          return (
                            <SortableGroupRow
                              key={group.id}
                              group={group}
                              index={globalIndex}
                              canManage={canManage}
                              canEditBadge={canEditBadge}
                              departmentBadgePrefix={departmentBadgePrefix}
                              isReorderActive={isReorderActive}
                              onNavigate={handleNavigate}
                              onBadgeUpdated={handleBadgeUpdated}
                            />
                          );
                        })}
                        {paddingBottom > 0 && (
                          <tr aria-hidden="true">
                            <td
                              colSpan={6}
                              style={{
                                height: `${paddingBottom}px`,
                                padding: 0,
                                border: 0,
                              }}
                            />
                          </tr>
                        )}
                      </SortableContext>
                    )}
                  </TableBody>
                </Table>
              </DndContext>
            </div >
            {/* Docked Pagination Bar inside the Table Card */}
            {total > 0 && (
              <div className="shrink-0 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5 border-t border-border py-2 px-3.5 bg-muted/25">
                <div className="flex items-center gap-4 flex-wrap">
                  <div className="text-[13px] text-muted-foreground">
                    {locale === "en" ? "Page " : "পৃষ্ঠা "}
                    <span className="font-medium tabular-nums text-foreground">{enToBnDigits(page)}</span>
                    {locale === "en" ? " of " : " / "}
                    <span className="font-medium tabular-nums text-foreground">{enToBnDigits(Math.max(1, totalPages))}</span>
                    {locale === "en" ? (
                      <> (Total <span className="font-medium tabular-nums text-foreground">{enToBnDigits(total)}</span> groups)</>
                    ) : (
                      <> (মোট <span className="font-medium tabular-nums text-foreground">{enToBnDigits(total)}</span> টি গ্রুপ)</>
                    )}
                  </div>

                  <div className="flex items-center gap-1.5">
                    <span className="text-xs text-muted-foreground whitespace-nowrap">
                      {locale === "en" ? "Per page:" : "প্রতি পেজে:"}
                    </span>
                    <div className="w-24">
                      <Select
                        value={String(pageSize)}
                        onValueChange={(val) => {
                          if (!val) return;
                          const newSize = Number(val);
                          setPageSize(newSize);
                          setPage(1);
                        }}
                      >
                        <SelectTrigger size="sm" className="text-xs w-full">
                          <SelectValue placeholder={pageSize >= 5000 ? (locale === "en" ? "All" : "সবগুলো") : enToBnDigits(pageSize)} />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="25">{enToBnDigits(25)}</SelectItem>
                          <SelectItem value="50">{enToBnDigits(50)}</SelectItem>
                          <SelectItem value="100">{enToBnDigits(100)}</SelectItem>
                          <SelectItem value="5000">{locale === "en" ? "All" : "সবগুলো"}</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-1.5">
                  <Button
                    variant="outline"
                    size="xs"
                    onClick={() => {
                      setPage((prev) => Math.max(1, prev - 1));
                    }}
                    disabled={page <= 1}
                  >
                    <ChevronLeftIcon className="size-3.5" />
                    {locale === "en" ? "Previous" : "পূর্ববর্তী"}
                  </Button>
                  <Button
                    variant="outline"
                    size="xs"
                    onClick={() => {
                      setPage((prev) => Math.min(totalPages, prev + 1));
                    }}
                    disabled={page >= totalPages}
                  >
                    {locale === "en" ? "Next" : "পরবর্তী"}
                    <ChevronRightIcon className="size-3.5" />
                  </Button>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </TooltipProvider>
  );
}
