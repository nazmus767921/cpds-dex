"use client";

import { useState, useEffect, useTransition } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  Search,
  Layers,
  Plus,
  GripVertical,
  ChevronRight,
  X,
} from "lucide-react";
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
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { toast } from "sonner";
import { EmptyState } from "@/components/ui/empty-state";
import { enToBnDigits } from "@/domain/reports/badge-type-mapper";
import { reorderGroupsAction } from "../actions/group-actions";
import type { GroupListItem } from "../services/group-service";

interface GroupDirectoryTableProps {
  groups: GroupListItem[];
  initialFilter?: string;
  canManage?: boolean;
}

const FILTER_CHIPS = [
  { key: "all", label: "সব" },
  { key: "needs-assistant", label: "সহকারী প্রয়োজন" },
  { key: "empty", label: "সদস্য নেই" },
] as const;

interface SortableGroupRowProps {
  group: GroupListItem;
  index: number;
  canManage: boolean;
  isReorderActive: boolean;
  onNavigate: (groupId: string) => void;
}

function SortableGroupRow({
  group,
  index,
  canManage,
  isReorderActive,
  onNavigate,
}: SortableGroupRowProps) {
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

  return (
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
      className={`group transition-colors cursor-pointer select-none ${
        isDragging
          ? "bg-muted [&>td]:bg-muted border-y-2 border-primary [&>td]:border-y-2 [&>td]:border-primary shadow-lg font-medium opacity-95"
          : "hover:bg-muted/50"
      }`}
    >
      {/* 1. Drag Grip + Serial No. */}
      <TableCell className="w-14 text-center px-2 py-3">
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
                  <GripVertical className="h-4 w-4" />
                </button>
              ) : (
                <Tooltip>
                  <TooltipTrigger
                    render={
                      <span
                        className="inline-flex items-center justify-center p-1 rounded text-muted-foreground/30 cursor-not-allowed"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <GripVertical className="h-4 w-4" />
                      </span>
                    }
                  />
                  <TooltipContent side="right">
                    সম্পূর্ণ তালিকা প্রদর্শনের সময় ক্রম সাজানো যাবে
                  </TooltipContent>
                </Tooltip>
              )}
            </>
          )}
          <span className="font-mono tabular-nums text-xs font-semibold text-muted-foreground">
            {enToBnDigits(index + 1)}
          </span>
        </div>
      </TableCell>

      {/* 2. Group Leader & Identity */}
      <TableCell className="py-3">
        <div className="flex items-center gap-2 flex-wrap">
          <span className="font-semibold text-foreground text-sm">
            {group.leader.fullName}
          </span>
          {group.leader.badgeNoOriginal && (
            <Badge
              variant="outline"
              className="font-mono tabular-nums text-xs bg-amber-500/10 text-amber-800 dark:text-amber-300 border-amber-500/30 px-2 py-0.2"
            >
              {group.leader.badgeNoOriginal}
            </Badge>
          )}
        </div>
        {(group.leader.ansarId || group.leader.phone) && (
          <div className="text-xs text-muted-foreground mt-0.5 flex items-center gap-1.5">
            {group.leader.ansarId && (
              <span>আইডি: {group.leader.ansarId}</span>
            )}
            {group.leader.ansarId && group.leader.phone && <span>•</span>}
            {group.leader.phone && <span>{group.leader.phone}</span>}
          </div>
        )}
      </TableCell>

      {/* 3. Assistant Group Leader */}
      <TableCell className="py-3">
        {hasAssistant ? (
          <div className="flex items-center gap-2 flex-wrap">
            <span className="font-medium text-foreground text-sm">
              {group.assistantLeader?.fullName}
            </span>
            {group.assistantLeader?.badgeNoOriginal && (
              <Badge
                variant="outline"
                className="font-mono tabular-nums text-xs bg-muted text-foreground/80 border-border px-2 py-0.2"
              >
                {group.assistantLeader.badgeNoOriginal}
              </Badge>
            )}
          </div>
        ) : (
          <div className="flex items-center gap-2">
            <span className="text-xs text-amber-700 dark:text-amber-400 font-medium">
              নির্ধারণ করা নেই
            </span>
            <Link
              href={`/groups/${group.id}`}
              onClick={(e) => e.stopPropagation()}
              className="text-xs text-primary underline hover:text-primary/80 font-medium"
            >
              নির্ধারণ করুন
            </Link>
          </div>
        )}
      </TableCell>

      {/* 4. Roster Member Count */}
      <TableCell className="text-center py-3">
        <div className="flex flex-col items-center gap-1">
          <Badge
            variant={group.memberCount === 0 ? "outline" : "secondary"}
            className={`font-mono tabular-nums text-xs px-2.5 py-0.5 ${
              group.memberCount === 0
                ? "border-amber-500/40 text-amber-700 dark:text-amber-400 bg-amber-500/5"
                : "text-foreground font-semibold"
            }`}
          >
            {enToBnDigits(group.memberCount)} জন
          </Badge>
          {group.missingBadgeCount > 0 && (
            <span className="text-[10px] font-medium text-amber-600 dark:text-amber-400 bg-amber-500/10 px-1.5 py-0.5 rounded border border-amber-500/20 whitespace-nowrap">
              {enToBnDigits(group.missingBadgeCount)} জনের ব্যাজ বাকি
            </span>
          )}
        </div>
      </TableCell>

      {/* 5. Navigation Affordance Chevron */}
      <TableCell className="w-10 text-right pr-4 py-3">
        <ChevronRight className="h-4 w-4 text-muted-foreground/60 group-hover:text-foreground group-hover:translate-x-0.5 transition-all inline-block" />
      </TableCell>
    </TableRow>
  );
}

export function GroupDirectoryTable({
  groups,
  initialFilter = "all",
  canManage = true,
}: GroupDirectoryTableProps) {
  const router = useRouter();
  const [, startTransition] = useTransition();

  const [tableGroups, setTableGroups] = useState<GroupListItem[]>(groups);
  const [searchTerm, setSearchTerm] = useState("");
  const [filterChip, setFilterChip] = useState<string>(
    FILTER_CHIPS.some((c) => c.key === initialFilter) ? initialFilter : "all"
  );

  // Synchronize local state with props when data changes
  useEffect(() => {
    setTableGroups(groups);
  }, [groups]);

  // Sync URL when filter changes
  useEffect(() => {
    const params = new URLSearchParams();
    if (filterChip && filterChip !== "all") {
      params.set("filter", filterChip);
    }
    const query = params.toString();
    router.replace(query ? `/groups?${query}` : "/groups", { scroll: false });
  }, [filterChip, router]);

  // Metric counts derived from local tableGroups
  const allCount = tableGroups.length;
  const needingAssistantCount = tableGroups.filter(
    (g) => !g.assistantLeader
  ).length;
  const emptyCount = tableGroups.filter((g) => g.memberCount === 0).length;

  // Filter conditions
  const isFilterActive = filterChip !== "all" || Boolean(searchTerm.trim());
  const isReorderActive = canManage && !isFilterActive && tableGroups.length > 1;

  const filteredGroups = tableGroups.filter((g) => {
    // 1. Filter chip condition
    if (filterChip === "needs-assistant" && g.assistantLeader) {
      return false;
    }
    if (filterChip === "empty" && g.memberCount > 0) {
      return false;
    }

    // 2. Search term condition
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

    const oldIndex = tableGroups.findIndex((g) => g.id === active.id);
    const newIndex = tableGroups.findIndex((g) => g.id === over.id);
    if (oldIndex === -1 || newIndex === -1) return;

    const previousOrder = tableGroups;
    const newOrder = arrayMove(tableGroups, oldIndex, newIndex);
    setTableGroups(newOrder);

    startTransition(async () => {
      const res = await reorderGroupsAction({
        orderedGroupIds: newOrder.map((g) => g.id),
      });

      if (res.success) {
        toast.success("গ্রুপের নতুন ক্রম সংরক্ষিত হয়েছে");
      } else {
        setTableGroups(previousOrder);
        toast.error(res.error || "গ্রুপের ক্রম সাজাতে ব্যর্থ হয়েছে");
      }
    });
  };

  const handleNavigate = (groupId: string) => {
    router.push(`/groups/${groupId}`);
  };

  return (
    <TooltipProvider delay={200}>
      <div className="space-y-4">
        {/* Streamlined Toolbar: Search & Unified Metric Filter Tabs */}
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          {/* Search Input with Clear Button */}
          <div className="relative flex-1 max-w-sm">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="লিডার, সহকারী বা ব্যাজ দিয়ে খুঁজুন..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-9 pr-8 h-9 text-xs sm:text-sm"
            />
            {searchTerm && (
              <button
                type="button"
                onClick={() => setSearchTerm("")}
                className="absolute right-2.5 top-2.5 text-muted-foreground hover:text-foreground p-0.5"
                aria-label="সার্চ ফিল্টার মুছে ফেলুন"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          {/* Unified Filter Tabs with Inline Dynamic Counts */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0">
            {FILTER_CHIPS.map((chip) => {
              const count =
                chip.key === "all"
                  ? allCount
                  : chip.key === "needs-assistant"
                  ? needingAssistantCount
                  : emptyCount;

              const isSelected = filterChip === chip.key;

              return (
                <Button
                  key={chip.key}
                  variant={isSelected ? "default" : "outline"}
                  size="sm"
                  onClick={() => setFilterChip(chip.key)}
                  className={`h-8 text-xs whitespace-nowrap rounded-full px-3.5 gap-1.5 transition-all ${
                    isSelected
                      ? "shadow-xs font-semibold"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  <span>{chip.label}</span>
                  <span
                    className={`font-mono tabular-nums text-[11px] px-1.5 py-0.2 rounded-full ${
                      isSelected
                        ? "bg-primary-foreground/20 text-primary-foreground font-bold"
                        : chip.key === "needs-assistant" && count > 0
                        ? "bg-amber-500/15 text-amber-800 dark:text-amber-300 font-semibold"
                        : chip.key === "empty" && count > 0
                        ? "bg-muted text-muted-foreground font-semibold"
                        : "bg-muted text-muted-foreground font-normal"
                    }`}
                  >
                    {enToBnDigits(count)}
                  </span>
                </Button>
              );
            })}
          </div>
        </div>

        {/* Directory Table */}
        <Card className="border shadow-xs overflow-hidden">
          <CardContent className="p-0 overflow-x-auto">
            <DndContext
              sensors={sensors}
              collisionDetection={closestCenter}
              modifiers={[restrictToVerticalAxis, restrictToWindowEdges]}
              onDragEnd={handleDragEnd}
            >
              <Table>
                <TableHeader className="bg-muted/30">
                  <TableRow className="hover:bg-transparent">
                    <TableHead className="w-14 text-center text-xs font-bold">
                      ক্র.
                    </TableHead>
                    <TableHead className="text-xs font-bold">
                      গ্রুপ লিডার
                    </TableHead>
                    <TableHead className="text-xs font-bold">
                      সহকারী লিডার
                    </TableHead>
                    <TableHead className="text-center text-xs font-bold">
                      সদস্য সংখ্যা
                    </TableHead>
                    <TableHead className="w-10 pr-4 text-right">
                      <span className="sr-only">বিস্তারিত</span>
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredGroups.length === 0 ? (
                    <TableRow>
                      <TableCell
                        colSpan={5}
                        className="p-4 text-center text-muted-foreground"
                      >
                        <EmptyState
                          icon={Layers}
                          title="কোনো গ্রুপ পাওয়া যায়নি"
                          description={
                            filterChip === "all" && !searchTerm
                              ? "এখনো কোনো গ্রুপ তৈরি করা হয়নি। প্রথম গ্রুপ তৈরি করুন।"
                              : "নির্বাচিত অনুসন্ধানে কোনো গ্রুপ পাওয়া যায়নি।"
                          }
                          action={{
                            label: "নতুন গ্রুপ তৈরি করুন",
                            href: "/groups?action=new",
                            icon: Plus,
                          }}
                          secondaryAction={
                            isFilterActive
                              ? {
                                  label: "ফিল্টার মুছে ফেলুন",
                                  onClick: () => {
                                    setFilterChip("all");
                                    setSearchTerm("");
                                  },
                                }
                              : undefined
                          }
                          className="border-0 shadow-none py-8"
                        />
                      </TableCell>
                    </TableRow>
                  ) : (
                    <SortableContext
                      items={filteredGroups.map((g) => g.id)}
                      strategy={verticalListSortingStrategy}
                    >
                      {filteredGroups.map((group, index) => (
                        <SortableGroupRow
                          key={group.id}
                          group={group}
                          index={index}
                          canManage={canManage}
                          isReorderActive={isReorderActive}
                          onNavigate={handleNavigate}
                        />
                      ))}
                    </SortableContext>
                  )}
                </TableBody>
              </Table>
            </DndContext>
          </CardContent>
        </Card>
      </div>
    </TooltipProvider>
  );
}
