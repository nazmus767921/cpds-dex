"use client";

import { useRef, useCallback, useState, useMemo, useTransition } from "react";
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
import { Checkbox } from "@/components/ui/checkbox";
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
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Edit,
  Archive,
  Users,
  UserPlus,
  Copy,
  Phone,
  Award,
  ChevronsUpDown,
  X,
  Check,
} from "lucide-react";
import { toast } from "sonner";
import { getBadgeColorClass } from "@/lib/badge-colors";
import type { PersonItem, GroupOptionSummary } from "./person-panel";
import type { DesignationOption } from "./person-sheet-form";
import { enToBnDigits } from "@/domain/reports/badge-type-mapper";
import { bnToEnDigits } from "@/domain/people/badge-sorter";
import { EmptyState } from "@/components/ui/empty-state";
import { InlineEditableCell } from "@/features/reports/components/inline-editable-cell";
import { updatePersonInlineFieldAction } from "@/features/people/actions/inline-update-action";
import {
  addMemberToGroupAction,
  transferMemberAction,
  removeMemberFromGroupAction,
} from "@/features/groups/actions/group-actions";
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
  designations?: DesignationOption[];
  activeGroups?: GroupOptionSummary[];
  onPersonUpdated?: (personId: string, patch: Partial<PersonItem>) => void;
}

const ROW_HEIGHT = 50;
const HEADER_HEIGHT = 44;

function InlineBadgeColorSelector({
  person,
  designations = [],
  canEdit,
  onUpdated,
}: {
  person: PersonItem;
  designations?: DesignationOption[];
  canEdit: boolean;
  onUpdated?: (personId: string, patch: Partial<PersonItem>) => void;
}) {
  const [isPending, startTransition] = useTransition();
  const { locale } = useI18n();

  const currentColor = person.badgeTypeLabel || "লাল";
  const badgeColorClass = getBadgeColorClass(currentColor);

  if (!canEdit || person.status === "archived") {
    return (
      <span
        className={cn(
          "inline-flex items-center justify-center font-bold text-xs px-2.5 py-0.5 rounded-full border shadow-none select-none",
          badgeColorClass
        )}
      >
        {currentColor}
      </span>
    );
  }

  const orangeDes = designations.find(
    (d) => d.category === "group_leader" || d.badgeTypeLabel === "কমলা"
  );
  const greenDes = designations.find(
    (d) => d.category === "deputy_head" || d.badgeTypeLabel === "সবুজ"
  );
  const yellowDesList = designations.filter(
    (d) => d.category === "assistant_deputy_head" || d.badgeTypeLabel === "হলুদ"
  );

  const handleSelectColor = (
    _color: "সবুজ" | "হলুদ" | "কমলা" | "লাল",
    targetDesignationId: string | null
  ) => {
    if (isPending) return;
    startTransition(async () => {
      try {
        const res = await updatePersonInlineFieldAction({
          personId: person.id,
          field: "designationId",
          value: targetDesignationId,
        });
        if (res.success) {
          onUpdated?.(person.id, {
            designationId: res.designationMeta?.designationId ?? null,
            designationNameBn: res.designationMeta?.designationNameBn ?? null,
            designationCategory: res.designationMeta?.designationCategory ?? null,
            badgeTypeLabel: res.designationMeta?.badgeTypeLabel ?? "লাল",
          });
          toast.success(
            locale === "en"
              ? "Badge color updated successfully"
              : "ব্যাজের ধরন পরিবর্তন করা হয়েছে"
          );
        } else {
          toast.error(res.error || "ব্যাজের ধরন পরিবর্তন করা যায়নি");
        }
      } catch (e) {
        toast.error(e instanceof Error ? e.message : "ত্রুটি ঘটেছে");
      }
    });
  };

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        disabled={isPending}
        className={cn(
          "inline-flex items-center justify-center font-medium text-xs px-2 py-0.5 rounded-md border transition-[opacity,background-color,border-color] duration-150 cursor-pointer hover:opacity-85 select-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
          badgeColorClass,
          isPending && "opacity-50 pointer-events-none"
        )}
        aria-label={
          locale === "en"
            ? `Change badge color (${currentColor})`
            : `ব্যাজের রঙ পরিবর্তন করুন (${currentColor})`
        }
      >
        <span>{currentColor}</span>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="center" className="min-w-28 p-1">
        <DropdownMenuGroup>
          {/* 1. কমলা (Group Leader) */}
          <DropdownMenuItem
            onClick={() => handleSelectColor("কমলা", orangeDes?.id ?? null)}
            className="cursor-pointer justify-center py-1 rounded"
          >
            <span
              className={cn(
                "w-full text-center font-bold text-xs px-2.5 py-0.5 rounded-full border",
                getBadgeColorClass("কমলা")
              )}
            >
              কমলা
            </span>
          </DropdownMenuItem>

          {/* 2. সবুজ (Deputy Head) */}
          <DropdownMenuItem
            onClick={() => handleSelectColor("সবুজ", greenDes?.id ?? null)}
            className="cursor-pointer justify-center py-1 rounded"
          >
            <span
              className={cn(
                "w-full text-center font-bold text-xs px-2.5 py-0.5 rounded-full border",
                getBadgeColorClass("সবুজ")
              )}
            >
              সবুজ
            </span>
          </DropdownMenuItem>

          {/* 3. হলুদ (Assistant Deputy Head) */}
          {yellowDesList.length > 1 ? (
            <DropdownMenuSub>
              <DropdownMenuSubTrigger className="py-1 justify-center rounded">
                <span
                  className={cn(
                    "w-full text-center font-bold text-xs px-2.5 py-0.5 rounded-full border",
                    getBadgeColorClass("হলুদ")
                  )}
                >
                  হলুদ
                </span>
              </DropdownMenuSubTrigger>
              <DropdownMenuSubContent className="min-w-36 p-1">
                <DropdownMenuGroup>
                  {yellowDesList.map((yd) => (
                    <DropdownMenuItem
                      key={yd.id}
                      onClick={() => handleSelectColor("হলুদ", yd.id)}
                      className="cursor-pointer text-xs py-1"
                    >
                      {yd.nameBn}
                    </DropdownMenuItem>
                  ))}
                </DropdownMenuGroup>
              </DropdownMenuSubContent>
            </DropdownMenuSub>
          ) : (
            <DropdownMenuItem
              onClick={() => handleSelectColor("হলুদ", yellowDesList[0]?.id ?? null)}
              className="cursor-pointer justify-center py-1 rounded"
            >
              <span
                className={cn(
                  "w-full text-center font-bold text-xs px-2.5 py-0.5 rounded-full border",
                  getBadgeColorClass("হলুদ")
                )}
              >
                হলুদ
              </span>
            </DropdownMenuItem>
          )}

          {/* 4. লাল (General Ansar) */}
          <DropdownMenuItem
            onClick={() => handleSelectColor("লাল", null)}
            className="cursor-pointer justify-center py-1 rounded"
          >
            <span
              className={cn(
                "w-full text-center font-bold text-xs px-2.5 py-0.5 rounded-full border",
                getBadgeColorClass("লাল")
              )}
            >
              লাল
            </span>
          </DropdownMenuItem>
        </DropdownMenuGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function InlineGroupSelect({
  person,
  activeGroups = [],
  canEdit,
  onUpdated,
}: {
  person: PersonItem;
  activeGroups?: GroupOptionSummary[];
  canEdit: boolean;
  onUpdated?: (personId: string, patch: Partial<PersonItem>) => void;
}) {
  const [open, setOpen] = useState(false);
  const [isPending, startTransition] = useTransition();
  const { locale } = useI18n();

  const isLeader = person.activeGroup?.isLeader;
  const isTopRole =
    person.designationCategory === "deputy_head" ||
    person.designationCategory === "assistant_deputy_head";

  if (isLeader) {
    return (
      <Badge
        variant="outline"
        className="text-xs px-2 py-0.5 bg-amber-500/10 text-amber-800 dark:text-amber-400 border-amber-500/20 max-w-full truncate font-medium select-none"
      >
        {locale === "en" ? "Group Leader" : "গ্রুপ লিডার"}
      </Badge>
    );
  }

  if (isTopRole) {
    return <span className="text-muted-foreground font-mono select-none">—</span>;
  }

  if (!canEdit || person.status === "archived") {
    if (person.activeGroup) {
      return (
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
            <span className="text-[10px] text-rose-600 dark:text-rose-400 font-semibold shrink-0">
              ({locale === "en" ? "Assistant" : "সহকারী"})
            </span>
          )}
        </Link>
      );
    }
    return (
      <span className="inline-flex items-center text-xs text-muted-foreground bg-muted/60 px-2 py-0.5 rounded-full select-none">
        {locale === "en" ? "No group" : "গ্রুপ নেই"}
      </span>
    );
  }

  const handleSelectGroup = (targetGroupId: string) => {
    setOpen(false);
    if (targetGroupId === person.activeGroup?.groupId) return;

    startTransition(async () => {
      try {
        if (!person.activeGroup) {
          const res = await addMemberToGroupAction({
            groupId: targetGroupId,
            personId: person.id,
            membershipRole: "regular_member",
          });
          if (res.success) {
            const target = activeGroups.find((g) => g.id === targetGroupId);
            onUpdated?.(person.id, {
              activeGroup: {
                groupId: targetGroupId,
                leaderName: target?.leaderName ?? "",
                leaderBadge: target?.leaderBadge ?? null,
                role: "regular_member",
                isLeader: false,
                membershipId: res.data?.id ?? null,
              },
            });
            toast.success(
              locale === "en"
                ? "Assigned to group successfully"
                : "গ্রুপে যুক্ত করা হয়েছে"
            );
          } else {
            toast.error(res.error || "গ্রুপে যুক্ত করা যায়নি");
          }
        } else {
          const res = await transferMemberAction({
            sourceGroupId: person.activeGroup.groupId,
            targetGroupId,
            personId: person.id,
          });
          if (res.success) {
            const target = activeGroups.find((g) => g.id === targetGroupId);
            onUpdated?.(person.id, {
              activeGroup: {
                ...person.activeGroup,
                groupId: targetGroupId,
                leaderName: target?.leaderName ?? "",
                leaderBadge: target?.leaderBadge ?? null,
              },
            });
            toast.success(
              locale === "en"
                ? "Transferred group successfully"
                : "গ্রুপ স্থানান্তর করা হয়েছে"
            );
          } else {
            toast.error(res.error || "স্থানান্তর করা যায়নি");
          }
        }
      } catch (e) {
        toast.error(e instanceof Error ? e.message : "ত্রুটি ঘটেছে");
      }
    });
  };

  const handleRemoveFromGroup = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!person.activeGroup?.membershipId || !person.activeGroup?.groupId || isPending) return;

    startTransition(async () => {
      try {
        const res = await removeMemberFromGroupAction({
          groupId: person.activeGroup!.groupId,
          membershipId: person.activeGroup!.membershipId!,
        });
        if (res.success) {
          onUpdated?.(person.id, { activeGroup: null });
          toast.success(
            locale === "en" ? "Removed from group" : "গ্রুপ থেকে সরানো হয়েছে"
          );
        } else {
          toast.error(res.error || "গ্রুপ থেকে সরানো যায়নি");
        }
      } catch (e) {
        toast.error(e instanceof Error ? e.message : "ত্রুটি ঘটেছে");
      }
    });
  };

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <div className="inline-flex items-center gap-1 max-w-full">
        <PopoverTrigger
          render={
            <button
              type="button"
              disabled={isPending}
              className={cn(
                "h-7 text-xs border border-transparent hover:border-border px-2 py-0.5 rounded-md transition-[color,background-color,border-color] duration-150 flex items-center gap-1.5 max-w-full truncate bg-transparent hover:bg-muted/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring text-left cursor-pointer",
                isPending && "opacity-50 pointer-events-none"
              )}
              aria-label={
                person.activeGroup
                  ? `গ্রুপ: ${person.activeGroup.leaderName}`
                  : "গ্রুপ নির্বাচন করুন"
              }
            >
              {person.activeGroup ? (
                <span className="flex items-center gap-1 truncate min-w-0">
                  <Users className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                  <span className="font-medium truncate">
                    {person.activeGroup.leaderName}
                  </span>
                  {person.activeGroup.leaderBadge && (
                    <span className="font-mono text-[11px] text-muted-foreground shrink-0">
                      ({person.activeGroup.leaderBadge})
                    </span>
                  )}
                  {person.activeGroup.role === "assistant_group_leader" && (
                    <span className="text-[11px] text-rose-600 dark:text-rose-400 font-medium shrink-0">
                      ({locale === "en" ? "Assistant" : "সহকারী"})
                    </span>
                  )}
                </span>
              ) : (
                <span className="flex items-center gap-1 text-muted-foreground">
                  <span>{locale === "en" ? "No group" : "গ্রুপ নেই"}</span>
                  <ChevronsUpDown className="h-3 w-3 opacity-50 shrink-0" />
                </span>
              )}
            </button>
          }
        />
        {person.activeGroup && (
          <button
            type="button"
            disabled={isPending}
            onClick={handleRemoveFromGroup}
            title={locale === "en" ? "Remove from group" : "গ্রুপ থেকে অপসারণ করুন"}
            aria-label={locale === "en" ? "Remove from group" : "গ্রুপ থেকে অপসারণ করুন"}
            className="h-5 w-5 rounded flex items-center justify-center text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors shrink-0 cursor-pointer"
          >
            <X className="h-3 w-3" />
          </button>
        )}
      </div>
      <PopoverContent
        align="start"
        side="bottom"
        sideOffset={4}
        className="w-64 p-0 shadow-lg border border-border bg-popover"
      >
        <Command
          filter={(value, search) => {
            const normalizedSearch = search.trim().toLowerCase();
            if (!normalizedSearch) return 1;
            const enDigitsSearch = bnToEnDigits(normalizedSearch);
            const bnDigitsSearch = enToBnDigits(normalizedSearch);

            const lowerValue = value.toLowerCase();
            if (
              lowerValue.includes(normalizedSearch) ||
              lowerValue.includes(enDigitsSearch) ||
              lowerValue.includes(bnDigitsSearch)
            ) {
              return 1;
            }
            return 0;
          }}
        >
          <CommandInput
            placeholder={
              locale === "en"
                ? "Search by leader name or badge..."
                : "লিডারের নাম বা ব্যাজ দিয়ে খুঁজুন..."
            }
            className="h-8 text-xs"
          />
          <CommandList className="max-h-56 p-1">
            <CommandEmpty className="py-3 text-center text-xs text-muted-foreground">
              {locale === "en" ? "No groups found" : "কোনো গ্রুপ পাওয়া যায়নি"}
            </CommandEmpty>
            <CommandGroup>
              {activeGroups.map((g) => {
                const isSelected = person.activeGroup?.groupId === g.id;
                const searchValue = `${g.leaderName} ${g.leaderBadge ?? ""} ${bnToEnDigits(g.leaderBadge ?? "")} ${enToBnDigits(g.leaderBadge ?? "")}`;
                return (
                  <CommandItem
                    key={g.id}
                    value={searchValue}
                    onSelect={() => handleSelectGroup(g.id)}
                    className="flex items-center justify-between text-xs py-1.5 px-2 cursor-pointer rounded"
                  >
                    <div className="flex items-center gap-1.5 truncate min-w-0">
                      <Users className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                      <span className="font-medium truncate">{g.leaderName}</span>
                      {g.leaderBadge && (
                        <span className="font-mono text-[11px] text-muted-foreground shrink-0">
                          ({g.leaderBadge})
                        </span>
                      )}
                    </div>
                    {isSelected && (
                      <Check className="h-3.5 w-3.5 text-primary shrink-0 ml-1" />
                    )}
                  </CommandItem>
                );
              })}
            </CommandGroup>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}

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
  onEdit,
  onArchive,
  departmentPrefix,
  onBadgeUpdated,
  designations = [],
  activeGroups = [],
  onPersonUpdated,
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
    initialRect: { width: 1200, height: 800 },
  });

  const selectedSet = useMemo(() => new Set(selectedIds), [selectedIds]);

  if (items.length === 0) {
    return (
      <EmptyState
        icon={Users}
        title={t("common.empty", "কোনো আনসার পাওয়া যায়নি")}
        description={
          locale === "en"
            ? "Change search filters or register a new Ansar."
            : "অনুসন্ধানের ফিল্টার পরিবর্তন করুন অথবা নতুন আনসার নিবন্ধন করুন।"
        }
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

  const allSelected =
    items.length > 0 &&
    selectedIds.length >= items.length &&
    items.every((i) => selectedSet.has(i.id));

  // 1 (checkbox) + 9 content columns = 10 columns total
  const totalColumns = (onToggleSelect ? 1 : 0) + 9;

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
      <Table noContainer className="table-fixed min-w-[1280px] w-full border-collapse">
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
            <TableHead className={`w-44 text-left font-semibold ${stickyHeaderCellClass}`}>
              {t("people.colName", "নাম")}
            </TableHead>
            <TableHead className={`w-32 text-center font-semibold ${stickyHeaderCellClass}`}>
              {t("people.colAnsarId", "আইডি নং")}
            </TableHead>
            <TableHead className={`w-36 text-center font-semibold ${stickyHeaderCellClass}`}>
              {locale === "en" ? "Batch Type" : "ব্যাজ ধরন"}
            </TableHead>
            <TableHead className={`w-28 text-center font-semibold ${stickyHeaderCellClass}`}>
              {t("people.colBadgeNo", "ব্যাজ নং")}
            </TableHead>
            <TableHead className={`w-44 text-left font-semibold ${stickyHeaderCellClass}`}>
              {t("people.colGroup", "গ্রুপ")}
            </TableHead>
            <TableHead className={`w-36 text-center font-semibold ${stickyHeaderCellClass}`}>
              {t("people.colPhone", "মোবাইল নং")}
            </TableHead>
            <TableHead className={`w-36 text-left font-semibold ${stickyHeaderCellClass}`}>
              {locale === "en" ? "Father's Name" : "পিতার নাম"}
            </TableHead>
            <TableHead className={`w-36 text-left font-semibold ${stickyHeaderCellClass}`}>
              {locale === "en" ? "Mother's Name" : "মাতার নাম"}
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

            return (
              <ContextMenu key={person.id}>
                <ContextMenuTrigger
                  render={
                    <TableRow
                      data-index={virtualRow.index}
                      className={`transition-colors hover:bg-muted/50 h-[50px] max-h-[50px] box-border ${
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

                  {/* 1. ক্র. নং (Serial No) */}
                  <TableCell className="w-14 text-center font-mono tabular-nums text-muted-foreground py-1.5 h-[50px] select-none">
                    {enToBnDigits(serialNo)}
                  </TableCell>

                  {/* 2. নাম (Full Name - Inline Editable) */}
                  <TableCell
                    className="w-44 font-medium text-foreground p-1 h-[50px]"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <InlineEditableCell
                      personId={person.id}
                      field="fullName"
                      value={person.fullName}
                      canEdit={canEdit && !isArchived}
                      placeholder={locale === "en" ? "Enter name" : "নাম লিখুন"}
                      onSuccess={(newVal) =>
                        onPersonUpdated?.(person.id, { fullName: newVal ?? "" })
                      }
                    />
                  </TableCell>

                  {/* 3. আইডি নং (Ansar ID - Inline Editable) */}
                  <TableCell
                    className="w-32 text-center font-mono text-sm uppercase p-1 h-[50px]"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <InlineEditableCell
                      personId={person.id}
                      field="ansarId"
                      value={person.ansarId}
                      canEdit={canEdit && !isArchived}
                      align="center"
                      placeholder="—"
                      onSuccess={(newVal) =>
                        onPersonUpdated?.(person.id, { ansarId: newVal })
                      }
                    />
                  </TableCell>

                  {/* 4. ব্যাজ ধরন (Badge Type - Inline Color Selector) */}
                  <TableCell
                    className="w-36 text-center p-1 h-[50px]"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <InlineBadgeColorSelector
                      person={person}
                      designations={designations}
                      canEdit={canEdit}
                      onUpdated={onPersonUpdated}
                    />
                  </TableCell>

                  {/* 5. ব্যাজ নং (Batch Number - Inline Editable with Prefix) */}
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

                  {/* 6. গ্রুপ (Group - Inline Select) */}
                  <TableCell
                    className="w-44 p-1 h-[50px]"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <InlineGroupSelect
                      person={person}
                      activeGroups={activeGroups}
                      canEdit={canEdit}
                      onUpdated={onPersonUpdated}
                    />
                  </TableCell>

                  {/* 7. মোবাইল নং (Mobile Number - Inline Editable) */}
                  <TableCell
                    className="w-36 text-center font-mono tabular-nums text-sm p-1 h-[50px]"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <InlineEditableCell
                      personId={person.id}
                      field="phone"
                      value={person.phone}
                      canEdit={canEdit && !isArchived}
                      align="center"
                      placeholder="—"
                      onSuccess={(newVal) =>
                        onPersonUpdated?.(person.id, { phone: newVal })
                      }
                    />
                  </TableCell>

                  {/* 8. পিতার নাম (Father's Name - Inline Editable) */}
                  <TableCell
                    className="w-36 text-left text-sm p-1 h-[50px]"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <InlineEditableCell
                      personId={person.id}
                      field="fatherName"
                      value={person.fatherName}
                      canEdit={canEdit && !isArchived}
                      placeholder="—"
                      onSuccess={(newVal) =>
                        onPersonUpdated?.(person.id, { fatherName: newVal })
                      }
                    />
                  </TableCell>

                  {/* 9. মাতার নাম (Mother's Name - Inline Editable) */}
                  <TableCell
                    className="w-36 text-left text-sm p-1 h-[50px]"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <InlineEditableCell
                      personId={person.id}
                      field="motherName"
                      value={person.motherName}
                      canEdit={canEdit && !isArchived}
                      placeholder="—"
                      onSuccess={(newVal) =>
                        onPersonUpdated?.(person.id, { motherName: newVal })
                      }
                    />
                  </TableCell>
                </ContextMenuTrigger>

                <ContextMenuContent className="w-56 text-xs">
                  <ContextMenuGroup>
                    <ContextMenuLabel className="truncate max-w-[200px]">
                      {person.fullName}
                    </ContextMenuLabel>
                    {canEdit && !isArchived && (
                      <ContextMenuItem
                        onClick={() => onEdit(person)}
                        className="cursor-pointer gap-2"
                      >
                        <Edit className="size-3.5 text-muted-foreground" />
                        <span>
                          {locale === "en" ? "Edit Profile" : "তথ্য সম্পাদনা করুন"}
                        </span>
                        <ContextMenuShortcut>Enter</ContextMenuShortcut>
                      </ContextMenuItem>
                    )}
                  </ContextMenuGroup>

                  <ContextMenuSeparator />

                  <ContextMenuGroup>
                    {person.ansarId && (
                      <ContextMenuItem
                        onClick={() => {
                          navigator.clipboard.writeText(person.ansarId!);
                          toast.success(
                            locale === "en"
                              ? `Copied Ansar ID (${person.ansarId})`
                              : `আইডি নং কপি করা হয়েছে (${person.ansarId})`
                          );
                        }}
                        className="cursor-pointer gap-2"
                      >
                        <Copy className="size-3.5 text-muted-foreground" />
                        <span>
                          {locale === "en" ? "Copy Ansar ID" : "আইডি নম্বর কপি"}
                        </span>
                      </ContextMenuItem>
                    )}

                    {person.badgeNoOriginal && (
                      <ContextMenuItem
                        onClick={() => {
                          navigator.clipboard.writeText(person.badgeNoOriginal!);
                          toast.success(
                            locale === "en"
                              ? `Copied Badge No (${person.badgeNoOriginal})`
                              : `ব্যাজ নং কপি করা হয়েছে (${person.badgeNoOriginal})`
                          );
                        }}
                        className="cursor-pointer gap-2"
                      >
                        <Award className="size-3.5 text-muted-foreground" />
                        <span>
                          {locale === "en" ? "Copy Badge No" : "ব্যাজ নম্বর কপি"}
                        </span>
                      </ContextMenuItem>
                    )}

                    {person.phone && (
                      <ContextMenuItem
                        onClick={() => {
                          navigator.clipboard.writeText(person.phone!);
                          toast.success(
                            locale === "en"
                              ? `Copied Mobile No (${person.phone})`
                              : `মোবাইল নম্বর কপি করা হয়েছে (${person.phone})`
                          );
                        }}
                        className="cursor-pointer gap-2"
                      >
                        <Phone className="size-3.5 text-muted-foreground" />
                        <span>
                          {locale === "en" ? "Copy Mobile No" : "মোবাইল নম্বর কপি"}
                        </span>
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
                          <span className="truncate">
                            {locale === "en"
                              ? `Go to Group Roster (${person.activeGroup.leaderName})`
                              : `গ্রুপ রস্টারে যান (${person.activeGroup.leaderName})`}
                          </span>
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
                              ? locale === "en"
                                ? "Restore Record"
                                : "পুনরুদ্ধার করুন"
                              : locale === "en"
                              ? "Archive Record"
                              : "আর্কাইভ করুন"}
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
