"use client";

import { useState, useEffect, useTransition, useMemo, useRef } from "react";
import { useVirtualizer } from "@tanstack/react-virtual";
import { toast } from "sonner";

import { EmptyState } from "@/components/ui/empty-state";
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
  MoreHorizontalIcon,
  ShieldCheckIcon,
  ShieldOffIcon,
  SwapIcon,
  UserRemoveIcon,
  SearchIcon,
  GripVerticalIcon,
  ErrorCircleIcon,
  IdCardIcon,
  DeleteIcon,
  SpinnerIcon,
  MembersIcon,
  ArrowUpIcon,
  ArrowDownIcon,
  UndoIcon,
  CopyIcon,
  PhoneIcon,
  AwardIcon,
} from "@/lib/icons";
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import {
  restrictToVerticalAxis,
  restrictToParentElement,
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
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  useEscapeClearSelection,
  useRangeSelection,
} from "@/hooks/use-range-selection";
import { SelectionHeaderMenu } from "@/components/shared/selection-header-menu";
import { cn } from "@/lib/utils";
import { getBadgeColorClass, getBadgeDotColorClass } from "@/lib/badge-colors";
import { Label } from "@/components/ui/label";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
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
  removeMemberFromGroupAction,
  addMemberToGroupAction,
  reorderGroupMembersAction,
  bulkRemoveMembersFromGroupsAction,
  demoteAssistantGroupLeaderAction,
  setAssistantGroupLeaderAction,
} from "@/features/groups/actions/group-actions";
import { bulkClearPeopleBadgesAction } from "@/features/people/actions/people-actions";
import { TransferMemberDialog } from "@/features/groups/components/transfer-member-dialog";
import { SmartBadgeAssignDialog } from "@/features/groups/components/smart-badge-assign-dialog";
import { clearGroupBadgesAction } from "@/features/groups/actions/express-checkin-actions";
import type { GroupListItem } from "@/features/groups/services/group-service";
import { formatBangladeshiPhone } from "@/domain/people/phone";
import { enToBnDigits } from "@/domain/reports/badge-type-mapper";
import { useI18n } from "@/lib/i18n";
import { InlineEditableCell } from "./inline-editable-cell";
import type { GroupReportRow } from "@/domain/reports/types";
import type { PeopleMissingFieldType } from "@/features/people/schemas/people-schemas";

const GROUP_MISSING_INFO_OPTIONS: Array<{
  key: PeopleMissingFieldType;
  labelBn: string;
  labelEn: string;
}> = [
  { key: "any", labelBn: "যেকোনো তথ্য নেই", labelEn: "Any missing info" },
  { key: "badge", labelBn: "ব্যাজ নম্বর", labelEn: "Badge No" },
  { key: "ansarId", labelBn: "আনসার আইডি", labelEn: "Ansar ID" },
  { key: "codeNo", labelBn: "কোড নম্বর", labelEn: "Code No" },
  { key: "phone", labelBn: "মোবাইল নম্বর", labelEn: "Phone" },
  { key: "fatherName", labelBn: "পিতার নাম", labelEn: "Father's Name" },
  { key: "motherName", labelBn: "মাতার নাম", labelEn: "Mother's Name" },
];

function isBlank(value: string | null | undefined): boolean {
  return !value || value.trim().length === 0;
}

function isRowMissingField(
  row: GroupReportRow,
  field: Exclude<PeopleMissingFieldType, "any">
): boolean {
  switch (field) {
    case "badge":
      return isBlank(row.badgeNo);
    case "ansarId":
      return isBlank(row.ansarId);
    case "codeNo":
      return isBlank(row.codeNo);
    case "phone":
      return isBlank(row.phone);
    case "fatherName":
      return isBlank(row.fatherName);
    case "motherName":
      return isBlank(row.motherName);
  }
}

interface GroupReportPreviewTableProps {
  groupId?: string;
  rows: GroupReportRow[];
  canEdit?: boolean;
  canManage?: boolean;
  allGroups?: GroupListItem[];
  departmentBadgePrefix?: string;
  onRowUpdated?: () => void;
  highlightedPersonId?: string | null;
}

function getRowId(row: GroupReportRow): string {
  return row.id || row.membershipId || row.personId;
}

interface SortableReportRowProps {
  row: GroupReportRow;
  originalIndex: number;
  totalRows: number;
  canEdit: boolean;
  canManage: boolean;
  isSearching: boolean;
  isPending: boolean;
  departmentBadgePrefix?: string;
  isHighlighted?: boolean;
  rowHeightClass?: string;
  isSelected?: boolean;
  onToggleSelect?: (shiftKey: boolean) => void;
  onCellUpdated: (
    personId: string,
    field: keyof GroupReportRow,
    newValue: string | null
  ) => void;
  onPromoteToTop: (membershipId: string, memberName?: string) => void;
  onDemoteAssistant: (personId: string, memberName?: string) => void;
  onMoveStep?: (currentIndex: number, direction: -1 | 1) => void;
  onTransfer: (candidate: {
    id: string;
    name: string;
    badgeNo?: string | null;
  }) => void;
  onRemove: (candidate: {
    id: string;
    personId: string;
    name: string;
    role: "assistant_group_leader" | "regular_member";
  }) => void;
}

function SortableReportRow({
  row,
  originalIndex,
  totalRows,
  canEdit,
  canManage,
  isSearching,
  isPending,
  departmentBadgePrefix,
  isHighlighted = false,
  rowHeightClass = "h-[46px]",
  isSelected = false,
  onToggleSelect,
  onCellUpdated,
  onPromoteToTop,
  onDemoteAssistant,
  onMoveStep,
  onTransfer,
  onRemove,
}: SortableReportRowProps) {
  const rowId = getRowId(row);
  const { t, locale } = useI18n();
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({
    id: rowId,
    disabled: !canManage || isSearching,
  });

  const isAssistant = row.membershipRole === "assistant_group_leader";
  const shiftKeyRef = useRef(false);

  const style: React.CSSProperties = {
    transform: CSS.Translate.toString(
      transform ? { ...transform, x: 0 } : null
    ),
    transition,
    zIndex: isDragging ? 50 : undefined,
    position: isDragging ? "relative" : undefined,
    backgroundColor: isDragging ? "var(--muted)" : undefined,
  };

  return (
    <ContextMenu>
      <ContextMenuTrigger
        render={
          <TableRow
            ref={setNodeRef}
            style={style}
            className={
              isDragging
                ? `${rowHeightClass} bg-muted [&>td]:bg-muted border-y-2 border-primary [&>td]:border-y-2 [&>td]:border-primary font-medium z-50 shadow-md`
                : isHighlighted
                ? `${rowHeightClass} bg-primary/20 hover:bg-primary/25 border-l-4 border-l-primary font-medium transition-colors duration-1000`
                : isSelected
                ? `${rowHeightClass} bg-primary/8 hover:bg-primary/12 border-l-2 border-l-primary transition-colors`
                : isAssistant
                ? `${rowHeightClass} bg-primary/5 hover:bg-primary/10 focus-within:bg-primary/12 border-l-4 border-l-primary font-medium`
                : `${rowHeightClass} hover:bg-muted/40 focus-within:bg-muted/25 transition-colors`
            }
          />
        }
      >
        {/* Selection checkbox column */}
        {onToggleSelect && (
          <TableCell
            className="w-14 p-0 text-center select-none cursor-pointer"
            onClick={(e) => {
              e.stopPropagation();
              if ((e.target as HTMLElement).closest('[data-slot="checkbox"]')) {
                return;
              }
              onToggleSelect(e.shiftKey);
            }}
            onPointerDown={(e) => {
              shiftKeyRef.current = e.shiftKey;
            }}
            onKeyDown={(e) => {
              shiftKeyRef.current = e.shiftKey;
            }}
          >
            <div className="flex h-full w-full items-center justify-center">
              <Checkbox
                checked={isSelected}
                onCheckedChange={() => {
                  onToggleSelect(shiftKeyRef.current);
                  shiftKeyRef.current = false;
                }}
                aria-label={`${row.name} নির্বাচন করুন`}
              />
            </div>
          </TableCell>
        )}

      {/* ক্র. নং (with integrated drag handle when reorderable) */}
      <TableCell
        className={cn(
          "px-2 font-mono tabular-nums text-xs font-semibold text-muted-foreground",
          canManage ? "w-18" : "w-14 text-right pr-3"
        )}
      >
        <div
          className={cn(
            "flex items-center gap-1",
            canManage ? "justify-between" : "justify-end"
          )}
        >
          {canManage &&
            (isSearching ? (
              <Tooltip>
                <TooltipTrigger
                  render={
                    <span className="inline-flex cursor-not-allowed text-muted-foreground/30 p-0.5 shrink-0">
                      <GripVerticalIcon className="h-4 w-4" />
                    </span>
                  }
                />
                <TooltipContent side="right">
                  রস্টার সাজাতে সার্চ ফিল্টার মুছে ফেলুন
                </TooltipContent>
              </Tooltip>
            ) : (
              <button
                type="button"
                {...attributes}
                {...listeners}
                aria-label={`পুনর্বিন্যাস করুন: ${row.name}`}
                className="inline-flex items-center justify-center p-0.5 rounded text-muted-foreground/60 hover:text-foreground cursor-grab active:cursor-grabbing hover:bg-muted/80 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring shrink-0 transition-colors"
              >
                <GripVerticalIcon className="h-4 w-4" />
              </button>
            ))}
          <span className="tabular-nums text-right flex-1 pr-1">
            {enToBnDigits(originalIndex + 1)}
          </span>
        </div>
      </TableCell>

      {/* ব্যাজ নং (Inline editable, right-aligned tabular) */}
      <TableCell className="w-28 text-right font-mono font-semibold p-1 pr-2">
        <InlineEditableCell
          personId={row.personId}
          field="badgeNoOriginal"
          value={row.badgeNo}
          canEdit={canEdit}
          align="right"
          badgePrefix={departmentBadgePrefix}
          onSuccess={(newVal) =>
            onCellUpdated(row.personId, "badgeNo", newVal)
          }
        />
      </TableCell>

      {/* ধরন (Quiet neutral chip + 6px crimson dot) */}
      <TableCell className="w-24 text-left px-2">
        <span
          className={cn(
            "inline-flex items-center gap-1.5 px-2 py-0.5 rounded-sm border text-xs font-medium select-none",
            getBadgeColorClass(row.badgeTypeLabel)
          )}
        >
          <span
            aria-hidden="true"
            className={cn("size-1.5 rounded-full shrink-0", getBadgeDotColorClass(row.badgeTypeLabel))}
          />
          <span>{row.badgeTypeLabel}</span>
        </span>
      </TableCell>

      {/* আইডি নং (Left-aligned monospace) */}
      <TableCell className="w-32 text-left font-mono uppercase text-xs p-1">
        <InlineEditableCell
          personId={row.personId}
          field="ansarId"
          value={row.ansarId}
          canEdit={canEdit}
          align="left"
          onSuccess={(newVal) =>
            onCellUpdated(row.personId, "ansarId", newVal)
          }
        />
      </TableCell>

      {/* কোড নং (Left-aligned monospace) */}
      <TableCell className="w-28 text-left font-mono uppercase text-xs p-1">
        <InlineEditableCell
          personId={row.personId}
          field="codeNo"
          value={row.codeNo}
          canEdit={canEdit}
          align="left"
          onSuccess={(newVal) =>
            onCellUpdated(row.personId, "codeNo", newVal)
          }
        />
      </TableCell>

      {/* নাম ও ভূমিকা (Sticky on narrow screens, Inline editable name) */}
      <TableCell className="w-48 p-1 sticky left-0 z-10 bg-card lg:static lg:bg-transparent">
        <InlineEditableCell
          personId={row.personId}
          field="fullName"
          value={row.name}
          canEdit={canEdit}
          className="font-medium text-foreground"
          onSuccess={(newVal) =>
            onCellUpdated(row.personId, "name", newVal ?? "")
          }
        />
      </TableCell>

      {/* মোবাইল নং (Left-aligned tabular) */}
      <TableCell className="w-36 text-left font-mono tabular-nums text-xs p-1">
        <InlineEditableCell
          personId={row.personId}
          field="phone"
          value={row.phone}
          canEdit={canEdit}
          align="left"
          renderValue={(val) => (val ? formatBangladeshiPhone(val) : "—")}
          onSuccess={(newVal) =>
            onCellUpdated(row.personId, "phone", newVal)
          }
        />
      </TableCell>

      {/* পিতা (Inline editable) */}
      <TableCell className="w-36 text-sm text-muted-foreground p-1">
        <InlineEditableCell
          personId={row.personId}
          field="fatherName"
          value={row.fatherName}
          canEdit={canEdit}
          onSuccess={(newVal) =>
            onCellUpdated(row.personId, "fatherName", newVal)
          }
        />
      </TableCell>

      {/* মাতা (Inline editable) */}
      <TableCell className="w-36 text-sm text-muted-foreground p-1">
        <InlineEditableCell
          personId={row.personId}
          field="motherName"
          value={row.motherName}
          canEdit={canEdit}
          onSuccess={(newVal) =>
            onCellUpdated(row.personId, "motherName", newVal)
          }
        />
      </TableCell>

      {/* Action 3-dots column replacing signature & remarks */}
      {canManage && (
        <TableCell className="w-14 text-center">
          <DropdownMenu>
            <DropdownMenuTrigger
              render={
                <Button
                  variant="ghost"
                  size="icon-xs"
                  aria-label={t.groupDetails.moreOptions}
                >
                  <MoreHorizontalIcon className="h-4 w-4" />
                </Button>
              }
            />
            <DropdownMenuContent align="end" className="w-64 p-1">
              <DropdownMenuGroup>
                <DropdownMenuLabel className="flex items-center justify-between gap-2 px-2 py-1.5 border-b border-border/70 mb-1">
                  <span className="text-xs font-semibold text-foreground truncate">
                    {row.name}
                  </span>
                  {row.badgeNo && (
                    <span className="font-mono tabular-nums text-[10px] font-medium px-1.5 py-0.5 rounded-[3px] border border-border bg-muted/60 text-muted-foreground shrink-0">
                      {row.badgeNo}
                    </span>
                  )}
                </DropdownMenuLabel>
              </DropdownMenuGroup>

              <DropdownMenuGroup>
                    {canManage && onMoveStep && !isSearching && (
                      <>
                        {originalIndex > 0 && (
                          <DropdownMenuItem
                            onClick={() => onMoveStep(originalIndex, -1)}
                            disabled={isPending}
                            className="h-8 cursor-pointer whitespace-nowrap"
                          >
                            <ArrowUpIcon className="size-3.5 text-muted-foreground" />
                            <span>{t.groupDetails.moveUpRow}</span>
                          </DropdownMenuItem>
                        )}
                        {totalRows !== undefined && originalIndex < totalRows - 1 && (
                          <DropdownMenuItem
                            onClick={() => onMoveStep(originalIndex, 1)}
                            disabled={isPending}
                            className="h-8 cursor-pointer whitespace-nowrap"
                          >
                            <ArrowDownIcon className="size-3.5 text-muted-foreground" />
                            <span>{t.groupDetails.moveDownRow}</span>
                          </DropdownMenuItem>
                        )}
                      </>
                    )}
                    {!isAssistant ? (
                      <DropdownMenuItem
                        onClick={() => onPromoteToTop(rowId, row.name)}
                        disabled={isPending}
                        className="h-8 cursor-pointer whitespace-nowrap"
                      >
                        <ShieldCheckIcon className="size-3.5 text-primary" />
                        <span>{t.groupDetails.promoteToFirst}</span>
                      </DropdownMenuItem>
                    ) : (
                      <DropdownMenuItem
                        onClick={() => onDemoteAssistant(row.personId, row.name)}
                        disabled={isPending}
                        className="h-8 cursor-pointer whitespace-nowrap"
                      >
                        <ShieldOffIcon className="size-3.5 text-muted-foreground" />
                        <span>{t.groupDetails.makeRegularAnsar}</span>
                      </DropdownMenuItem>
                    )}
                  </DropdownMenuGroup>
              <DropdownMenuSeparator className="my-1" />

              <DropdownMenuGroup>
                <DropdownMenuItem
                  onClick={() =>
                    onTransfer({
                      id: row.personId,
                      name: row.name,
                      badgeNo: row.badgeNo,
                    })
                  }
                  disabled={isPending}
                  className="h-8 cursor-pointer whitespace-nowrap"
                >
                  <SwapIcon className="size-3.5 text-muted-foreground" />
                  <span>{t.groupDetails.transferToOtherGroup}</span>
                </DropdownMenuItem>
              </DropdownMenuGroup>

              <DropdownMenuSeparator className="my-1" />

              <DropdownMenuGroup>
                <DropdownMenuItem
                  variant="destructive"
                  onClick={() =>
                    onRemove({
                      id: rowId,
                      personId: row.personId,
                      name: row.name,
                      role: isAssistant
                        ? "assistant_group_leader"
                        : "regular_member",
                    })
                  }
                  disabled={isPending}
                  className="h-8 cursor-pointer whitespace-nowrap"
                >
                  <UserRemoveIcon className="size-3.5" />
                  <span>{t.groupDetails.removeFromGroupAction}</span>
                </DropdownMenuItem>
              </DropdownMenuGroup>
            </DropdownMenuContent>
          </DropdownMenu>
        </TableCell>
      )}
      </ContextMenuTrigger>

      <ContextMenuContent className="w-56 text-xs">
        <ContextMenuGroup>
          <ContextMenuLabel className="truncate max-w-[200px]">
            {row.name || "সদস্য"}
          </ContextMenuLabel>
          {!isAssistant && canManage && (
            <ContextMenuItem
              onClick={() => onPromoteToTop(rowId, row.name || "")}
              disabled={isPending}
              className="cursor-pointer gap-2"
            >
              <ShieldCheckIcon className="size-3.5 text-primary" />
              <span>{t.groupDetails.promoteToFirst}</span>
            </ContextMenuItem>
          )}
          {isAssistant && canManage && (
            <ContextMenuItem
              onClick={() => onDemoteAssistant(row.personId, row.name || "")}
              disabled={isPending}
              className="cursor-pointer gap-2"
            >
              <ShieldOffIcon className="size-3.5 text-muted-foreground" />
              <span>{t.groupDetails.makeRegularAnsar}</span>
            </ContextMenuItem>
          )}
        </ContextMenuGroup>

        <ContextMenuSeparator />

        <ContextMenuGroup>
          {row.ansarId && (
            <ContextMenuItem
              onClick={() => {
                navigator.clipboard.writeText(row.ansarId!);
                toast.success(`আইডি নং কপি করা হয়েছে (${row.ansarId})`);
              }}
              className="cursor-pointer gap-2"
            >
              <CopyIcon className="size-3.5 text-muted-foreground" />
              <span>আইডি নম্বর কপি</span>
            </ContextMenuItem>
          )}

          {row.badgeNo && (
            <ContextMenuItem
              onClick={() => {
                navigator.clipboard.writeText(row.badgeNo!);
                toast.success(`ব্যাজ নং কপি করা হয়েছে (${row.badgeNo})`);
              }}
              className="cursor-pointer gap-2"
            >
              <AwardIcon className="size-3.5 text-muted-foreground" />
              <span>ব্যাজ নম্বর কপি ({row.badgeNo})</span>
            </ContextMenuItem>
          )}

          {row.phone && (
            <ContextMenuItem
              onClick={() => {
                navigator.clipboard.writeText(row.phone!);
                toast.success(`মোবাইল নম্বর কপি করা হয়েছে (${row.phone})`);
              }}
              className="cursor-pointer gap-2"
            >
              <PhoneIcon className="size-3.5 text-muted-foreground" />
              <span>মোবাইল নম্বর কপি</span>
            </ContextMenuItem>
          )}
        </ContextMenuGroup>

        {canManage && (
          <>
            <ContextMenuSeparator />
            <ContextMenuGroup>
              <ContextMenuItem
                onClick={() =>
                  onTransfer({
                    id: row.personId,
                    name: row.name || "",
                    badgeNo: row.badgeNo,
                  })
                }
                disabled={isPending}
                className="cursor-pointer gap-2"
              >
                <SwapIcon className="size-3.5 text-muted-foreground" />
                <span>{t.groupDetails.transferToOtherGroup}</span>
              </ContextMenuItem>

              <ContextMenuItem
                onClick={() =>
                  onRemove({
                    id: rowId,
                    personId: row.personId,
                    name: row.name || "",
                    role: isAssistant
                      ? "assistant_group_leader"
                      : "regular_member",
                  })
                }
                disabled={isPending}
                variant="destructive"
                className="cursor-pointer gap-2"
              >
                <UserRemoveIcon className="size-3.5" />
                <span>{t.groupDetails.removeFromGroupAction}</span>
              </ContextMenuItem>
            </ContextMenuGroup>
          </>
        )}
      </ContextMenuContent>
    </ContextMenu>
  );
}

export function GroupReportPreviewTable({
  groupId,
  rows,
  canEdit = false,
  canManage = false,
  allGroups = [],
  departmentBadgePrefix,
  onRowUpdated,
  highlightedPersonId,
}: GroupReportPreviewTableProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const { t, locale } = useI18n();
  const [tableRows, setTableRows] = useState<GroupReportRow[]>(rows);
  const [isPending, startTransition] = useTransition();

  const [transferCandidate, setTransferCandidate] = useState<{
    id: string;
    name: string;
    badgeNo?: string | null;
  } | null>(null);

  const [memberToRemove, setMemberToRemove] = useState<{
    id: string;
    personId: string;
    name: string;
    role: "assistant_group_leader" | "regular_member";
  } | null>(null);

  const [smartBadgeOpen, setSmartBadgeOpen] = useState(false);
  const [bulkAssignBadgesOpen, setBulkAssignBadgesOpen] = useState(false);
  const [bulkClearBadgesOpen, setBulkClearBadgesOpen] = useState(false);
  const [isBulkClearingBadges, setIsBulkClearingBadges] = useState(false);
  const [bulkRemoveOpen, setBulkRemoveOpen] = useState(false);
  const [isBulkRemoving, setIsBulkRemoving] = useState(false);
  const [clearGroupBadgesOpen, setClearGroupBadgesOpen] = useState(false);
  const [includeLeaderInClear, setIncludeLeaderInClear] = useState(false);
  const [isClearingGroupBadges, setIsClearingGroupBadges] = useState(false);
  const [missingFields, setMissingFields] = useState<PeopleMissingFieldType[]>([]);

  const toggleMissingField = (field: PeopleMissingFieldType) => {
    setMissingFields((prev) => {
      if (field === "any") {
        return prev.includes("any") ? [] : ["any"];
      }
      const withoutAny = prev.filter((f) => f !== "any");
      if (withoutAny.includes(field)) {
        return withoutAny.filter((f) => f !== field);
      }
      return [...withoutAny, field];
    });
  };

  const currentlyAssignedCount = useMemo(() => {
    return tableRows.filter((r) => r.badgeNo && r.badgeNo.trim()).length;
  }, [tableRows]);

  const handleClearGroupBadges = async () => {
    if (!groupId) return;
    setIsClearingGroupBadges(true);
    try {
      const res = await clearGroupBadgesAction({
        groupId,
        includeLeader: includeLeaderInClear,
      });

      if (res.success) {
        toast.success(
          `${enToBnDigits(res.data.count)} জন আনসারের ব্যাজ নম্বর মুছে ফেলা হয়েছে`
        );
        setClearGroupBadgesOpen(false);
        onRowUpdated?.();
      } else {
        toast.error(res.error || "ব্যাজ নম্বর মুছতে সমস্যা হয়েছে।");
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "ব্যাজ নম্বর মুছতে সমস্যা হয়েছে।");
    } finally {
      setIsClearingGroupBadges(false);
    }
  };

  useEffect(() => {
    setTableRows(rows);
  }, [rows]);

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

  const isSearching = searchQuery.trim().length > 0;

  const handleCellUpdated = (
    personId: string,
    field: keyof GroupReportRow,
    newValue: string | null
  ) => {
    setTableRows((prev) =>
      prev.map((r) =>
        r.personId === personId ? { ...r, [field]: newValue } : r
      )
    );
  };

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (!over || active.id === over.id) return;

    const oldIndex = tableRows.findIndex((r) => getRowId(r) === active.id);
    const newIndex = tableRows.findIndex((r) => getRowId(r) === over.id);
    if (oldIndex === -1 || newIndex === -1) return;

    const previousOrder = tableRows;
    const newOrder = arrayMove(tableRows, oldIndex, newIndex).map(
      (r, idx) => ({
        ...r,
        serialNo: idx + 1,
        serialNoBn: enToBnDigits(idx + 1),
        membershipRole: (idx === 0
          ? "assistant_group_leader"
          : "regular_member") as "assistant_group_leader" | "regular_member",
      })
    );

    setTableRows(newOrder);

    if (!groupId) return;

    startTransition(async () => {
      const res = await reorderGroupMembersAction({
        groupId,
        orderedMemberIds: newOrder.map(getRowId),
      });

      if (res.success) {
        toast.success("রস্টারের নতুন ক্রম সংরক্ষিত হয়েছে", {
          description: `সহকারী গ্রুপ লিডার: ${newOrder[0].name}`,
        });
      } else {
        setTableRows(previousOrder);
        toast.error(res.error || "রস্টার সাজাতে ব্যর্থ হয়েছে");
      }
    });
  };

  const handleMoveStep = (currentIndex: number, direction: -1 | 1) => {
    const targetIndex = currentIndex + direction;
    if (targetIndex < 0 || targetIndex >= tableRows.length) return;

    const previousOrder = tableRows;
    const newOrder = arrayMove(tableRows, currentIndex, targetIndex).map(
      (r, idx) => ({
        ...r,
        serialNo: idx + 1,
        serialNoBn: enToBnDigits(idx + 1),
        membershipRole: (idx === 0
          ? "assistant_group_leader"
          : "regular_member") as "assistant_group_leader" | "regular_member",
      })
    );

    setTableRows(newOrder);

    if (!groupId) return;

    startTransition(async () => {
      const res = await reorderGroupMembersAction({
        groupId,
        orderedMemberIds: newOrder.map(getRowId),
      });

      if (res.success) {
        toast.success("রস্টারের নতুন ক্রম সংরক্ষিত হয়েছে", {
          description: `সহকারী গ্রুপ লিডার: ${newOrder[0].name}`,
        });
      } else {
        setTableRows(previousOrder);
        toast.error(res.error || "রস্টার সাজাতে ব্যর্থ হয়েছে");
      }
    });
  };

  const handlePromoteToTop = (membershipId: string, memberName?: string) => {
    const currentIndex = tableRows.findIndex(
      (r) => getRowId(r) === membershipId
    );
    if (currentIndex <= 0) return;

    const previousOrder = tableRows;
    const newOrder = arrayMove(tableRows, currentIndex, 0).map(
      (r, idx) => ({
        ...r,
        serialNo: idx + 1,
        serialNoBn: enToBnDigits(idx + 1),
        membershipRole: (idx === 0
          ? "assistant_group_leader"
          : "regular_member") as "assistant_group_leader" | "regular_member",
      })
    );

    setTableRows(newOrder);

    if (!groupId) return;

    startTransition(async () => {
      const res = await reorderGroupMembersAction({
        groupId,
        orderedMemberIds: newOrder.map(getRowId),
      });

      if (res.success) {
        toast.success(
          `${memberName || "সদস্যকে"} সহকারী গ্রুপ লিডার হিসেবে ১ম ক্রমিকে নির্ধারণ করা হয়েছে`
        );
      } else {
        setTableRows(previousOrder);
        toast.error(res.error || "সহকারী নির্ধারণ করতে ব্যর্থ হয়েছে");
      }
    });
  };

  const handleDemoteAssistant = (personId: string, memberName?: string) => {
    if (!groupId) return;

    const previousOrder = tableRows;
    setTableRows((prev) =>
      prev.map((r) =>
        r.personId === personId
          ? { ...r, membershipRole: "regular_member" as const }
          : r
      )
    );

    startTransition(async () => {
      const res = await demoteAssistantGroupLeaderAction({
        groupId,
        personId,
      });

      if (res.success) {
        toast.success(
          `${memberName || "সদস্যকে"} সহকারী গ্রুপ লিডার থেকে সরিয়ে সাধারণ আনসার করা হয়েছে`,
          {
            action: {
              label: "পূর্বাবস্থা",
              onClick: async () => {
                const restoreRes = await setAssistantGroupLeaderAction({
                  groupId,
                  personId,
                });
                if (restoreRes.success) {
                  setTableRows((prev) =>
                    prev.map((r) =>
                      r.personId === personId
                        ? { ...r, membershipRole: "assistant_group_leader" as const }
                        : r
                    )
                  );
                  toast.success(
                    `${memberName || "সদস্যকে"} পুনরায় সহকারী করা হয়েছে`
                  );
                } else {
                  toast.error(
                    restoreRes.error || "পূর্বাবস্থায় ফিরিয়ে আনা যায়নি"
                  );
                }
              },
            },
          }
        );
      } else {
        setTableRows(previousOrder);
        toast.error(res.error || "সহকারী থেকে সরাতে ব্যর্থ হয়েছে");
      }
    });
  };

  const handleRemoveMemberConfirm = () => {
    if (!memberToRemove || !groupId) return;
    const {
      id: membershipId,
      personId,
      name: memberName,
      role: memberRole,
    } = memberToRemove;

    startTransition(async () => {
      const res = await removeMemberFromGroupAction({
        groupId,
        membershipId,
      });

      if (res.success) {
        setTableRows((prev) => {
          const remaining = prev.filter((r) => getRowId(r) !== membershipId);
          return remaining.map((r, idx) => ({
            ...r,
            serialNo: idx + 1,
            serialNoBn: enToBnDigits(idx + 1),
          }));
        });

        toast.success(
          `${memberName || "সদস্যকে"} গ্রুপ থেকে অপসারণ করা হয়েছে`,
          {
            action: {
              label: "পূর্বাবস্থা",
              onClick: async () => {
                const restoreRes = await addMemberToGroupAction({
                  groupId,
                  personId,
                  membershipRole: memberRole,
                });
                if (restoreRes.success) {
                  toast.success(
                    `${memberName || "সদস্যকে"} পুনরায় গ্রুপে যুক্ত করা হয়েছে`
                  );
                } else {
                  toast.error(
                    restoreRes.error || "পূর্বাবস্থায় ফিরিয়ে আনা যায়নি"
                  );
                }
              },
            },
          }
        );
      } else {
        toast.error(res.error || "আনসার অপসারণ করতে ব্যর্থ হয়েছে");
      }
      setMemberToRemove(null);
    });
  };

  const missingCounts = useMemo(() => {
    const counts = {
      any: 0,
      badge: 0,
      ansarId: 0,
      codeNo: 0,
      phone: 0,
      fatherName: 0,
      motherName: 0,
    };
    for (const row of tableRows) {
      const mBadge = isRowMissingField(row, "badge");
      const mAnsarId = isRowMissingField(row, "ansarId");
      const mCodeNo = isRowMissingField(row, "codeNo");
      const mPhone = isRowMissingField(row, "phone");
      const mFather = isRowMissingField(row, "fatherName");
      const mMother = isRowMissingField(row, "motherName");
      if (mBadge) counts.badge += 1;
      if (mAnsarId) counts.ansarId += 1;
      if (mCodeNo) counts.codeNo += 1;
      if (mPhone) counts.phone += 1;
      if (mFather) counts.fatherName += 1;
      if (mMother) counts.motherName += 1;
      if (mBadge || mAnsarId || mCodeNo || mPhone || mFather || mMother) {
        counts.any += 1;
      }
    }
    return counts;
  }, [tableRows]);

  const missingBadgeCount = missingCounts.badge;

  const filteredRows = tableRows.filter((row) => {
    if (missingFields.length > 0) {
      if (missingFields.includes("any")) {
        const hasAnyMissing =
          isRowMissingField(row, "badge") ||
          isRowMissingField(row, "ansarId") ||
          isRowMissingField(row, "codeNo") ||
          isRowMissingField(row, "phone") ||
          isRowMissingField(row, "fatherName") ||
          isRowMissingField(row, "motherName");
        if (!hasAnyMissing) return false;
      } else {
        const matchesSelected = missingFields.some((field) =>
          isRowMissingField(row, field as Exclude<PeopleMissingFieldType, "any">)
        );
        if (!matchesSelected) return false;
      }
    }
    if (!searchQuery.trim()) return true;
    const query = searchQuery.toLowerCase().trim();
    return (
      row.name.toLowerCase().includes(query) ||
      (row.badgeNo && row.badgeNo.toLowerCase().includes(query)) ||
      (row.ansarId && row.ansarId.toLowerCase().includes(query)) ||
      (row.codeNo && row.codeNo.toLowerCase().includes(query)) ||
      (row.phone && row.phone.includes(query))
    );
  });

  const visibleRowIds = useMemo(() => filteredRows.map(getRowId), [filteredRows]);
  const selection = useRangeSelection({ visibleIds: visibleRowIds });

  const selectedRows = useMemo(
    () => tableRows.filter((r) => selection.selectedSet.has(getRowId(r))),
    [tableRows, selection.selectedSet]
  );

  const selectedPersonIds = useMemo(
    () => selectedRows.map((r) => r.personId),
    [selectedRows]
  );

  const hasBulkOverlayOpen =
    bulkAssignBadgesOpen ||
    bulkClearBadgesOpen ||
    bulkRemoveOpen ||
    smartBadgeOpen ||
    clearGroupBadgesOpen ||
    Boolean(transferCandidate) ||
    Boolean(memberToRemove);

  useEscapeClearSelection(
    selection.selectedIds.length > 0 && !hasBulkOverlayOpen,
    selection.clearAll
  );

  const handleBulkClearBadgesConfirm = async () => {
    if (selectedPersonIds.length === 0) return;
    setIsBulkClearingBadges(true);
    try {
      const res = await bulkClearPeopleBadgesAction(selectedPersonIds);
      if (res.success) {
        const clearedSet = new Set(selectedPersonIds);
        setTableRows((prev) =>
          prev.map((r) =>
            clearedSet.has(r.personId) ? { ...r, badgeNo: null } : r
          )
        );
        toast.success(
          `${enToBnDigits(res.count)} জন আনসারের ব্যাজ নম্বর মুছে ফেলা হয়েছে`
        );
        selection.clearAll();
        setBulkClearBadgesOpen(false);
        onRowUpdated?.();
      } else {
        toast.error("ব্যাজ নম্বর মুছতে ব্যর্থ হয়েছে।");
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "একটি ত্রুটি ঘটেছে।");
    } finally {
      setIsBulkClearingBadges(false);
    }
  };

  const handleBulkRemoveConfirm = async () => {
    if (selectedPersonIds.length === 0 || !groupId) return;
    setIsBulkRemoving(true);
    try {
      const res = await bulkRemoveMembersFromGroupsAction({
        personIds: selectedPersonIds,
      });
      if (!res.success) {
        toast.error(res.error || "গ্রুপ থেকে সরাতে ব্যর্থ হয়েছে।");
        return;
      }

      const count = res.data?.count ?? 0;
      const skippedLeaderCount = res.data?.skippedLeaderCount ?? 0;

      if (count > 0) {
        const removedSet = new Set(selectedPersonIds);
        setTableRows((prev) => {
          const remaining = prev.filter((r) => !removedSet.has(r.personId));
          return remaining.map((r, idx) => ({
            ...r,
            serialNo: idx + 1,
            serialNoBn: enToBnDigits(idx + 1),
          }));
        });
        const suffix =
          skippedLeaderCount > 0
            ? ` (${enToBnDigits(skippedLeaderCount)} জন গ্রুপ লিডার বাদ)`
            : "";
        toast.success(
          `${enToBnDigits(count)} জন আনসারকে গ্রুপ থেকে সরানো হয়েছে${suffix}`
        );
        selection.clearAll();
        setBulkRemoveOpen(false);
        onRowUpdated?.();
      } else {
        toast.error(
          "নির্বাচিত কোনো আনসারকে গ্রুপ থেকে সরানো সম্ভব হয়নি।"
        );
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "একটি ত্রুটি ঘটেছে।");
    } finally {
      setIsBulkRemoving(false);
    }
  };

  const originalIndexMap = useMemo(() => {
    const map = new Map<string, number>();
    for (let i = 0; i < tableRows.length; i++) {
      map.set(getRowId(tableRows[i]), i);
    }
    return map;
  }, [tableRows]);

  const totalColumns = 10 + (canManage ? 1 : 0);

  const parentRef = useRef<HTMLDivElement>(null);
  const ROW_HEIGHT = 46;
  const rowHeightClass = "h-[46px]";

  const rowVirtualizer = useVirtualizer({
    count: filteredRows.length,
    getScrollElement: () => parentRef.current,
    estimateSize: () => ROW_HEIGHT,
    overscan: 8,
    initialRect: { width: 1000, height: 800 },
  });

  const virtualRows = rowVirtualizer.getVirtualItems();
  const totalSize = rowVirtualizer.getTotalSize();

  const paddingTop =
    virtualRows.length > 0 ? virtualRows[0]?.start ?? 0 : 0;
  const paddingBottom =
    virtualRows.length > 0
      ? Math.max(
          0,
          totalSize - (virtualRows[virtualRows.length - 1]?.end ?? 0)
        )
      : 0;

  return (
    <div className="flex flex-col h-full min-h-0">
      {/* Fused Command Toolbar (Flush Top of Table Sheet) */}
      <div className="shrink-0 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2 rounded-t-lg border border-b-0 border-border bg-muted/30 px-2.5 py-2">
        <div className="flex flex-wrap items-center gap-2 flex-1">
          <div className="relative w-full sm:w-64">
            <SearchIcon className="absolute left-2.5 top-1/2 -translate-y-1/2 size-3.5 text-muted-foreground" />
            <Input
              data-page-search="primary"
              aria-keyshortcuts="Control+F"
              placeholder={t.people.searchPlaceholder}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-8 text-base sm:text-[13px] h-8 bg-card"
            />
          </div>

          {(missingCounts.any > 0 || missingFields.length > 0) && (
            <Popover>
              <PopoverTrigger
                render={
                  <button
                    type="button"
                    className={`inline-flex items-center gap-1.5 h-8 px-2.5 rounded-md text-xs font-medium transition-colors border focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                      missingFields.length > 0
                        ? "bg-secondary text-foreground border-foreground/30 font-semibold"
                        : "bg-[var(--status-warning-bg)] text-[var(--status-warning)] border-[var(--status-warning-border)] hover:opacity-85"
                    }`}
                    aria-label={
                      locale === "en"
                        ? "Filter by missing info"
                        : "তথ্য অসম্পূর্ণ অনুযায়ী ফিল্টার করুন"
                    }
                  >
                    <ErrorCircleIcon className="size-3.5 shrink-0" />
                    <span className="tabular-nums">
                      {locale === "en"
                        ? `${missingCounts.any} Missing Info`
                        : `${enToBnDigits(missingCounts.any)} জন তথ্য অসম্পূর্ণ`}
                    </span>
                    {missingFields.length > 0 && (
                      <span className="text-[11px] bg-muted px-1.5 py-0 rounded-sm font-mono tabular-nums text-foreground">
                        {locale === "en"
                          ? missingFields.length
                          : enToBnDigits(missingFields.length)}
                      </span>
                    )}
                  </button>
                }
              />
              <PopoverContent align="start" className="w-64 p-2.5 space-y-2">
                <div className="flex items-center justify-between border-b border-border pb-1.5">
                  <span className="text-xs font-semibold text-foreground">
                    {locale === "en" ? "Missing Info Filter" : "তথ্য অসম্পূর্ণ ফিল্টার"}
                  </span>
                  {missingFields.length > 0 && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="xs"
                      className="h-6 px-1.5 text-xs text-muted-foreground hover:text-foreground"
                      onClick={() => setMissingFields([])}
                    >
                      <UndoIcon className="size-3" />
                      {locale === "en" ? "Clear" : "মুছুন"}
                    </Button>
                  )}
                </div>
                <div className="space-y-1">
                  {GROUP_MISSING_INFO_OPTIONS.map((option) => {
                    const checked = missingFields.includes(option.key);
                    const optionCount = missingCounts[option.key];
                    const inputId = `group-missing-${option.key}`;
                    return (
                      <label
                        key={option.key}
                        htmlFor={inputId}
                        className={`flex items-center justify-between gap-2 rounded-md px-2 py-1 text-xs cursor-pointer transition-colors hover:bg-muted/60 ${
                          option.key === "any"
                            ? "border-b border-border/60 pb-1.5 mb-1 rounded-b-none"
                            : ""
                        }`}
                      >
                        <span className="flex items-center gap-2 min-w-0">
                          <Checkbox
                            id={inputId}
                            checked={checked}
                            onCheckedChange={() => toggleMissingField(option.key)}
                          />
                          <span
                            className={
                              checked
                                ? "font-medium text-foreground"
                                : "text-foreground/90"
                            }
                          >
                            {locale === "en" ? option.labelEn : option.labelBn}
                          </span>
                        </span>
                        <span className="font-mono text-[11px] tabular-nums text-muted-foreground shrink-0">
                          {locale === "en"
                            ? optionCount
                            : enToBnDigits(optionCount)}
                        </span>
                      </label>
                    );
                  })}
                </div>
              </PopoverContent>
            </Popover>
          )}
        </div>

        <div className="flex items-center justify-between sm:justify-end gap-3 text-[13px] text-muted-foreground font-medium shrink-0">
          <span>
            {t.groupDetails.totalAnsars}{" "}
            <span className="font-mono font-semibold text-foreground tabular-nums">
              {enToBnDigits(tableRows.length)}
            </span>{" "}
            {t.common.personCount}
          </span>

          {canManage && groupId && (
            <div className="flex items-center gap-1.5">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setSmartBadgeOpen(true)}
              >
                <IdCardIcon className="size-3.5 text-muted-foreground" />
                <span>{t.groupDetails.assignBadge}</span>
                {missingBadgeCount > 0 && (
                  <span className="inline-flex items-center justify-center rounded-sm px-1.5 py-0 text-xs font-mono font-semibold tabular-nums bg-[var(--status-warning-bg)] text-[var(--status-warning)] border border-[var(--status-warning-border)]">
                    {enToBnDigits(missingBadgeCount)}
                  </span>
                )}
              </Button>

              <DropdownMenu>
                <DropdownMenuTrigger
                  render={
                    <Button
                      variant="outline"
                      size="icon-sm"
                      className="text-muted-foreground hover:text-foreground"
                      title={t.groupDetails.assignBadge}
                    >
                      <MoreHorizontalIcon className="size-3.5" />
                      <span className="sr-only">{t.groupDetails.moreOptions}</span>
                    </Button>
                  }
                />
                <DropdownMenuContent align="end" className="w-48">
                  <DropdownMenuGroup>
                    <DropdownMenuItem
                      onClick={() => setSmartBadgeOpen(true)}
                      className="text-xs gap-2"
                    >
                      <IdCardIcon className="h-3.5 w-3.5 text-primary" />
                      <span>{t.groupDetails.assignBadge}</span>
                    </DropdownMenuItem>
                    <DropdownMenuItem
                      onClick={() => setClearGroupBadgesOpen(true)}
                      className="text-xs gap-2 text-destructive focus:text-destructive focus:bg-destructive/10"
                    >
                      <DeleteIcon className="h-3.5 w-3.5" />
                      <span>{t.groupDetails.clearAllBadges}</span>
                    </DropdownMenuItem>
                  </DropdownMenuGroup>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          )}
        </div>
      </div>

      {selection.selectedIds.length > 0 && (
        <div className="shrink-0 flex flex-wrap items-center justify-between gap-2 rounded-none border border-b-0 border-border bg-muted/40 px-3 py-1.5 text-xs">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-semibold text-foreground tabular-nums">
              {enToBnDigits(selection.selectedIds.length)} জন নির্বাচিত
            </span>
            {selection.hiddenSelectedCount > 0 && (
              <span className="text-muted-foreground tabular-nums">
                ({enToBnDigits(selection.visibleSelectedCount)} জন দৃশ্যমান)
              </span>
            )}
            <Button
              type="button"
              variant="ghost"
              size="xs"
              onClick={selection.clearAll}
              className="text-muted-foreground hover:text-foreground gap-1.5"
            >
              নির্বাচন বাতিল
              <kbd className="hidden sm:inline-flex h-4 items-center rounded-sm border border-border bg-muted/60 px-1 font-mono text-[11px] leading-none text-muted-foreground">
                Esc
              </kbd>
            </Button>
          </div>

          {canManage && groupId && (
            <div className="flex flex-wrap items-center gap-1.5">
              <Button
                type="button"
                variant="outline"
                size="xs"
                onClick={() => setBulkAssignBadgesOpen(true)}
              >
                <IdCardIcon className="size-3.5" />
                ব্যাজ দিন
              </Button>
              <Button
                type="button"
                variant="outline"
                size="xs"
                onClick={() => setBulkClearBadgesOpen(true)}
                className="text-destructive border-destructive/30 hover:bg-destructive/10 hover:text-destructive"
              >
                <DeleteIcon className="size-3.5" />
                ব্যাজ মুছুন
              </Button>
              <Button
                type="button"
                variant="outline"
                size="xs"
                onClick={() => setBulkRemoveOpen(true)}
                className="text-destructive border-destructive/30 hover:bg-destructive/10 hover:text-destructive"
              >
                <UserRemoveIcon className="size-3.5" />
                গ্রুপ থেকে সরান
              </Button>
            </div>
          )}
        </div>
      )}

      {/* Virtualized Table Container */}
      <div className="flex-1 min-h-0 flex flex-col rounded-b-lg border border-border bg-card overflow-hidden relative">
        <div
          ref={parentRef}
          className={cn(
            filteredRows.length === 0
              ? "overflow-x-auto shrink-0"
              : "flex-1 min-h-0 overflow-auto"
          )}
        >
          <DndContext
          id={groupId ? `group-report-dnd-${groupId}` : "group-report-dnd"}
          sensors={sensors}
          collisionDetection={closestCenter}
          modifiers={[restrictToVerticalAxis, restrictToParentElement]}
          onDragEnd={handleDragEnd}
        >
          <SortableContext
            items={filteredRows.map(getRowId)}
            strategy={verticalListSortingStrategy}
          >
            <Table className="table-fixed min-w-[1050px] w-full">
              <TableHeader className="sticky top-0 z-20 bg-muted border-b border-border">
                <TableRow className="h-10 hover:bg-transparent">
                  <TableHead
                    className="w-14 p-0 text-center cursor-pointer select-none"
                    onClick={(e) => {
                      const target = e.target as HTMLElement;
                      if (
                        target.closest('[data-slot="checkbox"]') ||
                        target.closest("button") ||
                        target.closest('[role="menu"]') ||
                        target.closest('[data-slot="popover-content"]')
                      ) {
                        return;
                      }
                      selection.toggleAllVisible();
                    }}
                  >
                    <div className="flex h-full w-full items-center justify-center">
                      <SelectionHeaderMenu
                        visibleIds={visibleRowIds}
                        totalSelectedCount={selection.selectedIds.length}
                        visibleSelectedCount={selection.visibleSelectedCount}
                        allVisibleSelected={selection.allVisibleSelected}
                        someVisibleSelected={selection.someVisibleSelected}
                        onToggleAllVisible={selection.toggleAllVisible}
                        onSelectAllVisible={selection.selectAllVisible}
                        onInvertVisible={selection.invertVisible}
                        onClearAll={selection.clearAll}
                        onApplyInterval={selection.applyInterval}
                        locale="bn"
                        ariaLabel="দৃশ্যমান সকল সদস্য নির্বাচন করুন"
                      />
                    </div>
                  </TableHead>
                  <TableHead
                    className={cn(
                      "text-right pr-3",
                      canManage ? "w-18" : "w-14"
                    )}
                  >
                    {t.groupDetails.tableColSerial}
                  </TableHead>
                  <TableHead className="w-28 text-right pr-3">{t.groupDetails.tableColBadge}</TableHead>
                  <TableHead className="w-24 text-left px-2">{t.designations.badgeType}</TableHead>
                  <TableHead className="w-32 text-left">{t.groupDetails.tableColAnsarId}</TableHead>
                  <TableHead className="w-28 text-left">{t.groupDetails.tableColCode}</TableHead>
                  <TableHead className="w-48 text-left sticky left-0 z-30 bg-muted/85 lg:static lg:bg-transparent">{t.groupDetails.tableColName}</TableHead>
                  <TableHead className="w-36 text-left">{t.groupDetails.tableColPhone}</TableHead>
                  <TableHead className="w-36 text-left">{t.groupDetails.tableColFather}</TableHead>
                  <TableHead className="w-36 text-left">{t.groupDetails.tableColMother}</TableHead>
                  {canManage && (
                    <TableHead className="w-14 text-center">
                      <span className="sr-only">{t.common.actions}</span>
                    </TableHead>
                  )}
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredRows.length > 0 && (
                  <>
                    {paddingTop > 0 && (
                      <TableRow className="border-0 hover:bg-transparent">
                        <TableCell
                          style={{ height: `${paddingTop}px` }}
                          colSpan={totalColumns}
                          className="p-0 border-0"
                        />
                      </TableRow>
                    )}
                    {virtualRows.map((virtualRow) => {
                      const row = filteredRows[virtualRow.index];
                      if (!row) return null;
                      const rowId = getRowId(row);
                      const originalIndex =
                        originalIndexMap.get(rowId) ?? virtualRow.index;
                      return (
                        <SortableReportRow
                          key={rowId}
                          row={row}
                          originalIndex={
                            originalIndex !== -1
                              ? originalIndex
                              : virtualRow.index
                          }
                          totalRows={tableRows.length}
                          canEdit={canEdit}
                          canManage={canManage}
                          departmentBadgePrefix={departmentBadgePrefix}
                          isSearching={isSearching}
                          isPending={isPending}
                          isHighlighted={
                            row.personId === highlightedPersonId
                          }
                          rowHeightClass={rowHeightClass}
                          isSelected={selection.selectedSet.has(rowId)}
                          onToggleSelect={(shiftKey) =>
                            selection.toggleRow(rowId, virtualRow.index, shiftKey)
                          }
                          onCellUpdated={handleCellUpdated}
                          onPromoteToTop={handlePromoteToTop}
                          onDemoteAssistant={handleDemoteAssistant}
                          onMoveStep={handleMoveStep}
                          onTransfer={setTransferCandidate}
                          onRemove={setMemberToRemove}
                        />
                      );
                    })}
                    {paddingBottom > 0 && (
                      <TableRow className="border-0 hover:bg-transparent">
                        <TableCell
                          style={{ height: `${paddingBottom}px` }}
                          colSpan={totalColumns}
                          className="p-0 border-0"
                        />
                      </TableRow>
                    )}
                  </>
                )}
              </TableBody>
            </Table>
          </SortableContext>
        </DndContext>
        </div>

        {filteredRows.length === 0 && (
          <div className="flex-1 flex items-center justify-center min-h-[240px] px-4">
            <EmptyState
              icon={searchQuery.trim() ? SearchIcon : MembersIcon}
              title={
                searchQuery.trim()
                  ? t.command.notFound
                  : t.groupDetails.emptyGroupMembers
              }
              description={
                searchQuery.trim()
                  ? `"${searchQuery}" ${t.groupDetails.noAnsarsFoundForQuery}`
                  : t.groupDetails.emptyGroupMembersDesc
              }
              action={
                searchQuery.trim()
                  ? {
                      label: t.groupDetails.resetSearch,
                      onClick: () => setSearchQuery(""),
                    }
                  : undefined
              }
              className="border-0 rounded-none bg-transparent shadow-none py-10"
            />
          </div>
        )}
      </div>

      {/* Transfer Member Dialog */}
      {groupId && (
        <TransferMemberDialog
          currentGroupId={groupId}
          personId={transferCandidate?.id ?? ""}
          personName={transferCandidate?.name ?? ""}
          personBadgeNo={transferCandidate?.badgeNo}
          allGroups={allGroups}
          open={!!transferCandidate}
          onOpenChange={(open) => !open && setTransferCandidate(null)}
        />
      )}

      {/* Smart Badge Allocation Dialog (full group) */}
      {groupId && canManage && (
        <SmartBadgeAssignDialog
          groupId={groupId}
          rows={tableRows}
          open={smartBadgeOpen}
          onOpenChange={setSmartBadgeOpen}
          defaultPrefix={departmentBadgePrefix}
        />
      )}

      {/* Bulk Assign Badges Dialog (selected rows) */}
      {groupId && canManage && (
        <SmartBadgeAssignDialog
          groupId={groupId}
          rows={selectedRows}
          open={bulkAssignBadgesOpen}
          onOpenChange={setBulkAssignBadgesOpen}
          defaultPrefix={departmentBadgePrefix}
          onSuccess={() => {
            selection.clearAll();
            onRowUpdated?.();
          }}
        />
      )}

      {/* Bulk Clear Badges Confirmation Dialog */}
      {groupId && canManage && (
        <AlertDialog
          open={bulkClearBadgesOpen}
          onOpenChange={setBulkClearBadgesOpen}
        >
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>
                {enToBnDigits(selectedPersonIds.length)} জনের ব্যাজ নম্বর মুছুন
              </AlertDialogTitle>
              <AlertDialogDescription>
                নির্বাচিত {enToBnDigits(selectedPersonIds.length)} জন আনসারের ব্যাজ নম্বর ফাঁকা হয়ে যাবে। এই পরিবর্তন পূর্বাবস্থায় ফেরানো যাবে না।
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel disabled={isBulkClearingBadges}>
                {t.common.cancel}
              </AlertDialogCancel>
              <AlertDialogAction
                onClick={(e) => {
                  e.preventDefault();
                  handleBulkClearBadgesConfirm();
                }}
                disabled={isBulkClearingBadges}
                className="bg-destructive text-destructive-foreground hover:bg-destructive/90 gap-1.5"
              >
                {isBulkClearingBadges ? (
                  <>
                    <SpinnerIcon className="h-3.5 w-3.5 animate-spin" />
                    মুছা হচ্ছে…
                  </>
                ) : (
                  `${enToBnDigits(selectedPersonIds.length)} জনের ব্যাজ মুছুন`
                )}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      )}

      {/* Bulk Remove Members Confirmation Dialog */}
      {groupId && canManage && (
        <AlertDialog
          open={bulkRemoveOpen}
          onOpenChange={setBulkRemoveOpen}
        >
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>
                {enToBnDigits(selectedPersonIds.length)} জন আনসারকে গ্রুপ থেকে সরান
              </AlertDialogTitle>
              <AlertDialogDescription>
                নির্বাচিত {enToBnDigits(selectedPersonIds.length)} জন আনসার এই গ্রুপ থেকে অপসারিত হবেন এবং বাকি সদস্যদের ক্রমিক নম্বর পুনরায় সাজানো হবে।
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel disabled={isBulkRemoving}>
                {t.common.cancel}
              </AlertDialogCancel>
              <AlertDialogAction
                onClick={(e) => {
                  e.preventDefault();
                  handleBulkRemoveConfirm();
                }}
                disabled={isBulkRemoving}
                className="bg-destructive text-destructive-foreground hover:bg-destructive/90 gap-1.5"
              >
                {isBulkRemoving ? (
                  <>
                    <SpinnerIcon className="h-3.5 w-3.5 animate-spin" />
                    সরানো হচ্ছে…
                  </>
                ) : (
                  `${enToBnDigits(selectedPersonIds.length)} জনকে সরান`
                )}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      )}

      {/* Remove Member Confirmation Dialog */}
      <AlertDialog
        open={!!memberToRemove}
        onOpenChange={(open) => !open && setMemberToRemove(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t.groupDetails.removeMemberModalTitle}</AlertDialogTitle>
            <AlertDialogDescription>
              {t.groupDetails.removeMemberModalDesc.replace("{name}", memberToRemove?.name || "")}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isPending}>{t.common.cancel}</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleRemoveMemberConfirm}
              disabled={isPending}
              className="bg-destructive hover:bg-destructive/90 text-destructive-foreground"
            >
              {t.groupDetails.removeActionBtn}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Clear Group Badges Confirmation Dialog */}
      {groupId && canManage && (
        <AlertDialog
          open={clearGroupBadgesOpen}
          onOpenChange={setClearGroupBadgesOpen}
        >
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle className="text-base sm:text-lg">
                {t.groupDetails.clearBadgesModalTitle}
              </AlertDialogTitle>
              <AlertDialogDescription className="text-xs sm:text-sm space-y-3">
                <span>
                  {t.groupDetails.clearBadgesModalDesc.replace("{count}", enToBnDigits(currentlyAssignedCount))}
                </span>
                <span className="pt-2 flex items-center gap-2">
                  <Checkbox
                    id="table-include-leader-badge"
                    checked={includeLeaderInClear}
                    onCheckedChange={(checked) =>
                      setIncludeLeaderInClear(Boolean(checked))
                    }
                  />
                  <Label
                    htmlFor="table-include-leader-badge"
                    className="text-xs font-normal text-foreground cursor-pointer select-none"
                  >
                    {t.groupDetails.includeLeaderAndAsst}
                  </Label>
                </span>
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel disabled={isClearingGroupBadges}>
                {t.common.cancel}
              </AlertDialogCancel>
              <AlertDialogAction
                onClick={(e) => {
                  e.preventDefault();
                  handleClearGroupBadges();
                }}
                disabled={isClearingGroupBadges}
                className="bg-destructive text-destructive-foreground hover:bg-destructive/90 gap-1.5"
              >
                {isClearingGroupBadges ? (
                  <>
                    <SpinnerIcon className="h-3.5 w-3.5 animate-spin" />
                    {t.groupDetails.clearingState}
                  </>
                ) : (
                  t.groupDetails.confirmClearBadges
                )}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      )}
    </div>
  );
}
