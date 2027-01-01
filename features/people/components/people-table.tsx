"use client";

import { useRef, useCallback, useState, useMemo, useTransition, useEffect } from "react";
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
import {
  EditIcon,
  ArchiveIcon,
  MembersIcon,
  UserAddIcon,
  CopyIcon,
  PhoneIcon,
  AwardIcon,
  ChevronsUpDownIcon,
  CloseIcon,
  CheckIcon,
  EyeIcon,
  LockIcon,
} from "@/lib/icons";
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
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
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

import { toast } from "sonner";
import {
  getBadgeColorClass,
  getBadgeDotColorClass,
  getDualCueBadgeLabel,
} from "@/lib/badge-colors";
import {
  isDesignationOccupiedByOther,
  isSingletonDesignationCategory,
} from "@/domain/designations/singleton";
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
import { useRangeSelection } from "@/hooks/use-range-selection";
import { SelectionHeaderMenu } from "@/components/shared/selection-header-menu";

export interface PeopleTableProps {
  items: PersonItem[];
  page: number;
  pageSize: number;
  filter?: string;
  selectedIds?: string[];
  onSelectionChange?: (nextIds: string[]) => void;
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

const COMFORTABLE_ROW_HEIGHT = 46;
const HEADER_HEIGHT = 40;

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
  const dotClass = getBadgeDotColorClass(currentColor);
  const dualCueText = getDualCueBadgeLabel(
    currentColor,
    person.designationNameBn,
    person.activeGroup?.role === "assistant_group_leader"
  );

  if (!canEdit || person.status === "archived") {
    return (
      <span
        className={cn(
          "inline-flex items-center gap-1.5 font-medium text-xs px-2 py-0.5 rounded-sm border select-none max-w-full truncate",
          badgeColorClass
        )}
        title={dualCueText}
      >
        <span aria-hidden="true" className={cn("size-1.5 rounded-full shrink-0", dotClass)} />
        <span className="truncate">{dualCueText}</span>
      </span>
    );
  }

  const singletonItems = designations.filter((d) =>
    isSingletonDesignationCategory(d.category)
  );
  const groupLeaderItems = designations.filter(
    (d) => d.category === "group_leader"
  );
  const otherItems = designations.filter(
    (d) =>
      !isSingletonDesignationCategory(d.category) &&
      d.category !== "group_leader"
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
              ? "Designation & badge type updated"
              : "পদবি ও ব্যাজের ধরন পরিবর্তন করা হয়েছে"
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
          "inline-flex items-center gap-1.5 font-medium text-xs px-2 py-0.5 rounded-sm border transition-[opacity,background-color,border-color] duration-150 cursor-pointer hover:opacity-85 select-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring max-w-full truncate",
          badgeColorClass,
          isPending && "opacity-50 pointer-events-none"
        )}
        aria-label={
          locale === "en"
            ? `Change designation & badge (${dualCueText})`
            : `পদবি ও ব্যাজ পরিবর্তন করুন (${dualCueText})`
        }
      >
        <span aria-hidden="true" className={cn("size-1.5 rounded-full shrink-0", dotClass)} />
        <span className="truncate">{dualCueText}</span>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="min-w-68 max-w-xs p-1 border border-border bg-popover shadow-lg">
        {singletonItems.length > 0 && (
          <DropdownMenuGroup>
            <DropdownMenuLabel className="px-2 py-1 text-xs font-medium text-muted-foreground leading-[1.55]">
              শীর্ষ নেতৃত্ব (একক পদ)
            </DropdownMenuLabel>
            {singletonItems.map((d) => {
              const occupiedByOther = isDesignationOccupiedByOther(d, person.id);
              const isSelected = person.designationId === d.id;
              return (
                <DropdownMenuItem
                  key={d.id}
                  disabled={occupiedByOther}
                  onClick={() => handleSelectColor(d.badgeTypeLabel as "সবুজ" | "হলুদ" | "কমলা" | "লাল", d.id)}
                  aria-label={
                    occupiedByOther
                      ? `${d.nameBn} (${d.badgeTypeLabel}) — নির্ধারিত: ${d.activeHolderName}`
                      : isSelected
                        ? `${d.nameBn} (${d.badgeTypeLabel}) — বর্তমান`
                        : `${d.nameBn} (${d.badgeTypeLabel}) — ফাঁকা`
                  }
                  className={cn(
                    "cursor-pointer gap-2 py-1.5 items-start",
                    occupiedByOther && "opacity-60 cursor-not-allowed"
                  )}
                >
                  <span
                    className={cn(
                      "size-2 rounded-full shrink-0 mt-1.5",
                      getBadgeDotColorClass(d.badgeTypeLabel)
                    )}
                  />
                  <div className="flex flex-col flex-1 min-w-0">
                    <div className="flex items-center gap-1.5 min-w-0">
                      {occupiedByOther && (
                        <LockIcon
                          aria-hidden="true"
                          className="size-3 shrink-0 text-muted-foreground"
                        />
                      )}
                      <span className="truncate text-sm font-medium leading-[1.5]">
                        {d.nameBn}
                      </span>
                    </div>
                    <span
                      className={cn(
                        "text-xs leading-[1.45] truncate",
                        isSelected
                          ? "text-primary font-medium"
                          : "text-muted-foreground"
                      )}
                    >
                      {occupiedByOther
                        ? `নির্ধারিত: ${d.activeHolderName}`
                        : isSelected
                          ? "বর্তমান"
                          : "ফাঁকা"}
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0 mt-0.5">
                    <span
                      className={cn(
                        "inline-flex items-center rounded px-1.5 py-0.5 text-[11px] font-medium leading-[1.3] border",
                        getBadgeColorClass(d.badgeTypeLabel)
                      )}
                    >
                      {d.badgeTypeLabel}
                    </span>
                    <span aria-hidden="true" className="flex size-3.5 shrink-0 items-center justify-center">
                      {isSelected && (
                        <CheckIcon aria-hidden="true" className="size-3.5 text-primary" />
                      )}
                    </span>
                  </div>
                </DropdownMenuItem>
              );
            })}
          </DropdownMenuGroup>
        )}

        {singletonItems.length > 0 && <DropdownMenuSeparator />}

        {groupLeaderItems.length > 0 && (
          <DropdownMenuGroup>
            <DropdownMenuLabel className="px-2 py-1 text-xs font-medium text-muted-foreground leading-[1.55]">
              গ্রুপ নেতৃত্ব
            </DropdownMenuLabel>
            {groupLeaderItems.map((d) => {
              const isSelected = person.designationId === d.id;
              return (
                <DropdownMenuItem
                  key={d.id}
                  onClick={() => handleSelectColor("কমলা", d.id)}
                  className="cursor-pointer gap-2 py-1.5"
                >
                  <span
                    className={cn(
                      "size-2 rounded-full shrink-0",
                      getBadgeDotColorClass(d.badgeTypeLabel)
                    )}
                  />
                  <span className="flex-1 truncate text-sm font-medium leading-[1.5]">
                    {d.nameBn}
                  </span>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <span
                      className={cn(
                        "inline-flex items-center rounded px-1.5 py-0.5 text-[11px] font-medium leading-[1.3] border",
                        getBadgeColorClass(d.badgeTypeLabel)
                      )}
                    >
                      {d.badgeTypeLabel}
                    </span>
                    <span aria-hidden="true" className="flex size-3.5 shrink-0 items-center justify-center">
                      {isSelected && (
                        <CheckIcon aria-hidden="true" className="size-3.5 text-primary" />
                      )}
                    </span>
                  </div>
                </DropdownMenuItem>
              );
            })}
          </DropdownMenuGroup>
        )}

        {otherItems.length > 0 && (
          <DropdownMenuGroup>
            {otherItems.map((d) => {
              const isSelected = person.designationId === d.id;
              return (
                <DropdownMenuItem
                  key={d.id}
                  onClick={() => handleSelectColor(d.badgeTypeLabel as "সবুজ" | "হলুদ" | "কমলা" | "লাল", d.id)}
                  className="cursor-pointer gap-2 py-1.5"
                >
                  <span
                    className={cn(
                      "size-2 rounded-full shrink-0",
                      getBadgeDotColorClass(d.badgeTypeLabel)
                    )}
                  />
                  <span className="flex-1 truncate text-sm font-medium leading-[1.5]">
                    {d.nameBn}
                  </span>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <span
                      className={cn(
                        "inline-flex items-center rounded px-1.5 py-0.5 text-[11px] font-medium leading-[1.3] border",
                        getBadgeColorClass(d.badgeTypeLabel)
                      )}
                    >
                      {d.badgeTypeLabel}
                    </span>
                    <span aria-hidden="true" className="flex size-3.5 shrink-0 items-center justify-center">
                      {isSelected && (
                        <CheckIcon aria-hidden="true" className="size-3.5 text-primary" />
                      )}
                    </span>
                  </div>
                </DropdownMenuItem>
              );
            })}
          </DropdownMenuGroup>
        )}

        <DropdownMenuSeparator />

        <DropdownMenuGroup>
          <DropdownMenuLabel className="px-2 py-1 text-xs font-medium text-muted-foreground leading-[1.55]">
            সাধারণ সদস্য
          </DropdownMenuLabel>
          <DropdownMenuItem
            onClick={() => handleSelectColor("লাল", null)}
            className="cursor-pointer gap-2 py-1.5"
          >
            <span className={cn("size-2 rounded-full shrink-0", getBadgeDotColorClass("লাল"))} />
            <span className="flex-1 text-sm font-medium leading-[1.5]">আনসার (সাধারণ)</span>
            <div className="flex items-center gap-1.5 shrink-0">
              <span
                className={cn(
                  "inline-flex items-center rounded px-1.5 py-0.5 text-[11px] font-medium leading-[1.3] border",
                  getBadgeColorClass("লাল")
                )}
              >
                লাল
              </span>
              <span aria-hidden="true" className="flex size-3.5 shrink-0 items-center justify-center">
                {!person.designationId && (
                  <CheckIcon aria-hidden="true" className="size-3.5 text-primary" />
                )}
              </span>
            </div>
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
  const [removeDialogOpen, setRemoveDialogOpen] = useState(false);
  const [isPending, startTransition] = useTransition();
  const { locale, t } = useI18n();

  const isLeader = person.activeGroup?.isLeader;
  const isTopRole =
    person.designationCategory === "deputy_head" ||
    person.designationCategory === "assistant_deputy_head";

  if (isLeader) {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs px-2 py-0.5 rounded-sm border border-[var(--badge-group-leader-border)] bg-[var(--badge-group-leader-bg)] text-[var(--badge-group-leader)] max-w-full truncate font-medium select-none">
        <span aria-hidden="true" className="size-1.5 rounded-full bg-[var(--badge-group-leader-dot)] shrink-0" />
        <span className="truncate">{locale === "en" ? "Group Leader" : "গ্রুপ লিডার"}</span>
      </span>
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
          <MembersIcon className="h-3.5 w-3.5 text-muted-foreground group-hover:text-primary shrink-0" />
          <span className="font-medium group-hover:text-primary truncate">
            {person.activeGroup.leaderName}
          </span>
          {person.activeGroup.leaderBadge && (
            <span className="font-mono text-xs text-muted-foreground shrink-0">
              ({person.activeGroup.leaderBadge})
            </span>
          )}
          {person.activeGroup.role === "assistant_group_leader" && (
            <span className="text-xs text-[var(--status-danger)] font-semibold shrink-0">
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

  const handleRemoveButtonClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!person.activeGroup?.membershipId || !person.activeGroup?.groupId || isPending) return;
    setRemoveDialogOpen(true);
  };

  const handleRemoveFromGroup = () => {
    if (!person.activeGroup?.membershipId || !person.activeGroup?.groupId || isPending) return;

    startTransition(async () => {
      try {
        const res = await removeMemberFromGroupAction({
          groupId: person.activeGroup!.groupId,
          membershipId: person.activeGroup!.membershipId!,
        });
        if (res.success) {
          onUpdated?.(person.id, { activeGroup: null });
          setRemoveDialogOpen(false);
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
    <>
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
                  <MembersIcon className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                  <span className="font-medium truncate">
                    {person.activeGroup.leaderName}
                  </span>
                  {person.activeGroup.leaderBadge && (
                    <span className="font-mono text-xs text-muted-foreground shrink-0">
                      ({person.activeGroup.leaderBadge})
                    </span>
                  )}
                  {person.activeGroup.role === "assistant_group_leader" && (
                    <span className="text-xs text-[var(--status-danger)] font-medium shrink-0">
                      ({locale === "en" ? "Assistant" : "সহকারী"})
                    </span>
                  )}
                </span>
              ) : (
                <span className="flex items-center gap-1 text-muted-foreground">
                  <span>{locale === "en" ? "No group" : "গ্রুপ নেই"}</span>
                  <ChevronsUpDownIcon className="h-3 w-3 opacity-50 shrink-0" />
                </span>
              )}
            </button>
          }
        />
        {person.activeGroup && (
          <button
            type="button"
            disabled={isPending}
            onClick={handleRemoveButtonClick}
            title={locale === "en" ? "Remove from group" : "গ্রুপ থেকে অপসারণ করুন"}
            aria-label={locale === "en" ? "Remove from group" : "গ্রুপ থেকে অপসারণ করুন"}
            className="h-5 w-5 rounded flex items-center justify-center text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <CloseIcon className="h-3 w-3" />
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
                      <MembersIcon className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                      <span className="font-medium truncate">{g.leaderName}</span>
                      {g.leaderBadge && (
                        <span className="font-mono text-xs text-muted-foreground shrink-0">
                          ({g.leaderBadge})
                        </span>
                      )}
                    </div>
                    {isSelected && (
                      <CheckIcon className="h-3.5 w-3.5 text-primary shrink-0 ml-1" />
                    )}
                  </CommandItem>
                );
              })}
            </CommandGroup>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
    <AlertDialog open={removeDialogOpen} onOpenChange={setRemoveDialogOpen}>
      <AlertDialogContent onClick={(e) => e.stopPropagation()}>
        <AlertDialogHeader>
          <AlertDialogTitle>{t.dossier.removeConfirmTitle}</AlertDialogTitle>
          <AlertDialogDescription>
            {locale === "en"
              ? `${person.fullName} will be removed from ${person.activeGroup?.leaderName ? `${person.activeGroup.leaderName}'s group` : "the current group"}. You can re-assign them at any time.`
              : `${person.fullName}-কে ${person.activeGroup?.leaderName ? `${person.activeGroup.leaderName}-এর গ্রুপ` : "বর্তমান গ্রুপ"} থেকে অপসারণ করা হবে। প্রয়োজন হলে পরে পুনরায় গ্রুপে যুক্ত করা যাবে।`}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={isPending}>{t.common.cancel}</AlertDialogCancel>
          <AlertDialogAction
            onClick={(e) => {
              e.preventDefault();
              handleRemoveFromGroup();
            }}
            disabled={isPending}
            className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
          >
            {isPending ? t.dossier.removing : t.dossier.removeAction}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
    </>
  );
}

export function PeopleTable({
  items,
  page,
  pageSize,
  filter = "all",
  selectedIds = [],
  onSelectionChange,
  onToggleSelect,
  onToggleSelectAll,
  canEdit,
  canArchive,
  onView,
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

  const rowHeight = COMFORTABLE_ROW_HEIGHT;
  const rowHeightClass = "h-[46px] max-h-[46px]";

  const getItemKey = useCallback(
    (index: number) => items[index]?.id ?? index,
    [items]
  );

  const rowVirtualizer = useVirtualizer({
    count: items.length,
    getScrollElement: () => parentRef.current,
    estimateSize: () => rowHeight,
    scrollMargin: HEADER_HEIGHT,
    overscan: 12,
    getItemKey,
    initialRect: { width: 1200, height: 800 },
  });

  useEffect(() => {
    rowVirtualizer.measure();
  }, [rowHeight, rowVirtualizer]);

  const visibleIds = useMemo(() => items.map((i) => i.id), [items]);
  const selectionEnabled = Boolean(onSelectionChange || onToggleSelect);
  const shiftKeyRef = useRef(false);

  const selection = useRangeSelection({
    visibleIds,
    selectedIds,
    onSelectionChange,
  });

  const selectedSet = selection.selectedSet;

  // 1 (checkbox) + 9 content columns + 1 dossier inspect column = 11 columns total
  const totalColumns = (selectionEnabled ? 1 : 0) + 10;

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
    "sticky top-0 z-20 select-none border-b border-border transition-colors duration-150 ease-out",
    isScrolled ? "bg-muted" : "bg-muted/45"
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
      className="flex-1 h-full min-h-[420px] overflow-auto bg-card relative"
    >
      <Table
        noContainer
        className={cn(
          "table-fixed min-w-[1260px] w-full border-collapse",
          items.length === 0 && "h-full"
        )}
      >
        <TableHeader className="sticky top-0 z-20 bg-muted">
          <TableRow className="hover:bg-transparent h-10 border-b border-border">
            {selectionEnabled && (
              <TableHead
                className={`w-14 p-0 text-center cursor-pointer select-none ${stickyHeaderCellClass}`}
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
                  if (onSelectionChange) {
                    selection.toggleAllVisible();
                  } else {
                    onToggleSelectAll?.();
                  }
                }}
              >
                <div className="flex h-full w-full items-center justify-center">
                  {onSelectionChange ? (
                    <SelectionHeaderMenu
                      visibleIds={visibleIds}
                      totalSelectedCount={selection.selectedIds.length}
                      visibleSelectedCount={selection.visibleSelectedCount}
                      allVisibleSelected={selection.allVisibleSelected}
                      someVisibleSelected={selection.someVisibleSelected}
                      onToggleAllVisible={selection.toggleAllVisible}
                      onSelectAllVisible={selection.selectAllVisible}
                      onInvertVisible={selection.invertVisible}
                      onClearAll={selection.clearAll}
                      onApplyInterval={selection.applyInterval}
                      locale={locale === "en" ? "en" : "bn"}
                      ariaLabel="সকল আনসার নির্বাচন করুন"
                    />
                  ) : (
                    <Checkbox
                      checked={selection.allVisibleSelected}
                      indeterminate={selection.someVisibleSelected && !selection.allVisibleSelected}
                      onCheckedChange={onToggleSelectAll}
                      aria-label="সকল আনসার নির্বাচন করুন"
                    />
                  )}
                </div>
              </TableHead>
            )}
            <TableHead className={`w-14 text-right pr-3 font-medium ${stickyHeaderCellClass}`}>
              {t("people.colSerial", "ক্র. নং")}
            </TableHead>
            <TableHead className={`w-44 text-left font-medium sticky left-0 z-30 lg:static ${stickyHeaderCellClass}`}>
              {t("people.colName", "নাম")}
            </TableHead>
            <TableHead className={`w-32 text-left font-medium ${stickyHeaderCellClass}`}>
              {t("people.colAnsarId", "আইডি নং")}
            </TableHead>
            <TableHead className={`w-40 text-left font-medium ${stickyHeaderCellClass}`}>
              {locale === "en" ? "Badge Type" : "ব্যাজ ধরন"}
            </TableHead>
            <TableHead className={`w-28 text-right pr-3 font-medium ${stickyHeaderCellClass}`}>
              {t("people.colBadgeNo", "ব্যাজ নং")}
            </TableHead>
            <TableHead className={`w-44 text-left font-medium ${stickyHeaderCellClass}`}>
              {t("people.colGroup", "গ্রুপ")}
            </TableHead>
            <TableHead className={`w-36 text-left font-medium ${stickyHeaderCellClass}`}>
              {t("people.colPhone", "মোবাইল নং")}
            </TableHead>
            <TableHead className={`w-36 text-left font-medium ${stickyHeaderCellClass}`}>
              {locale === "en" ? "Father's Name" : "পিতার নাম"}
            </TableHead>
            <TableHead className={`w-36 text-left font-medium ${stickyHeaderCellClass}`}>
              {locale === "en" ? "Mother's Name" : "মাতার নাম"}
            </TableHead>
            <TableHead className={`w-11 text-center p-0 ${stickyHeaderCellClass}`}>
              <span className="sr-only">
                {locale === "en" ? "Inspect Dossier" : "ডসিয়ার দেখুন"}
              </span>
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody className={items.length === 0 ? "h-full" : undefined}>
          {items.length === 0 ? (
            <TableRow className="h-full hover:bg-transparent border-0">
              <TableCell
                colSpan={totalColumns}
                className="h-full border-0 p-0 text-center align-middle"
              >
                <div className="flex h-full min-h-[260px] w-full items-center justify-center">
                  <EmptyState
                    icon={MembersIcon}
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
                            icon: UserAddIcon,
                          }
                        : undefined
                    }
                    secondaryAction={{
                      label: t("nav.importFromFile", "ফাইল থেকে তালিকা আনুন"),
                      href: "/imports/new",
                    }}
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
                      className={`group/row transition-colors hover:bg-muted/40 focus-within:bg-muted/25 ${rowHeightClass} box-border ${
                        isArchived ? "opacity-60 bg-muted/20" : ""
                      } ${isSelected ? "bg-primary/8 border-l-2 border-l-primary" : ""}`}
                    />
                  }
                >
                  {selectionEnabled && (
                    <TableCell
                      className={`w-14 p-0 text-center select-none cursor-pointer ${rowHeightClass}`}
                      onClick={(e) => {
                        e.stopPropagation();
                        if ((e.target as HTMLElement).closest('[data-slot="checkbox"]')) {
                          return;
                        }
                        if (onSelectionChange) {
                          selection.toggleRow(
                            person.id,
                            virtualRow.index,
                            e.shiftKey
                          );
                        } else {
                          onToggleSelect?.(person.id);
                        }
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
                            if (onSelectionChange) {
                              selection.toggleRow(
                                person.id,
                                virtualRow.index,
                                shiftKeyRef.current
                              );
                            } else {
                              onToggleSelect?.(person.id);
                            }
                            shiftKeyRef.current = false;
                          }}
                          aria-label={`${person.fullName} নির্বাচন করুন`}
                        />
                      </div>
                    </TableCell>
                  )}

                  {/* 1. ক্র. নং (Serial No - Right Aligned Tabular) */}
                  <TableCell className={`w-14 text-right pr-3 font-mono tabular-nums text-xs text-muted-foreground py-1 ${rowHeightClass} select-none`}>
                    {enToBnDigits(serialNo)}
                  </TableCell>

                  {/* 2. নাম (Full Name - Sticky on narrow screens, Inline Editable) */}
                  <TableCell
                    className={`w-44 font-medium text-foreground p-1 ${rowHeightClass} sticky left-0 z-10 bg-card group-hover/row:bg-muted/40 lg:static lg:bg-transparent lg:group-hover/row:bg-transparent`}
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

                  {/* 3. আইডি নং (Ansar ID - Left Aligned Monospace) */}
                  <TableCell
                    className="w-32 text-left font-mono uppercase p-1 h-[46px]"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <InlineEditableCell
                      personId={person.id}
                      field="ansarId"
                      value={person.ansarId}
                      canEdit={canEdit && !isArchived}
                      align="left"
                      placeholder="—"
                      onSuccess={(newVal) =>
                        onPersonUpdated?.(person.id, { ansarId: newVal })
                      }
                    />
                  </TableCell>

                  {/* 4. ব্যাজ ধরন (Dual-Cue Dot + Role/Color Selector) */}
                  <TableCell
                    className="w-40 text-left px-2 py-1 h-[46px]"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <InlineBadgeColorSelector
                      person={person}
                      designations={designations}
                      canEdit={canEdit}
                      onUpdated={onPersonUpdated}
                    />
                  </TableCell>

                  {/* 5. ব্যাজ নং (Badge Number - Right Aligned Tabular) */}
                  <TableCell
                    className="w-28 text-right font-mono font-semibold p-1 pr-2 h-[46px]"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <InlineEditableCell
                      personId={person.id}
                      field="badgeNoOriginal"
                      value={person.badgeNoOriginal}
                      canEdit={canEdit && !isArchived}
                      align="right"
                      placeholder="—"
                      badgePrefix={departmentPrefix}
                      onSuccess={(newVal) => onBadgeUpdated?.(person.id, newVal)}
                    />
                  </TableCell>

                  {/* 6. গ্রুপ (Group - Inline Select) */}
                  <TableCell
                    className="w-44 px-2 py-1 h-[46px]"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <InlineGroupSelect
                      person={person}
                      activeGroups={activeGroups}
                      canEdit={canEdit}
                      onUpdated={onPersonUpdated}
                    />
                  </TableCell>

                  {/* 7. মোবাইল নং (Mobile Number - Left Aligned Tabular) */}
                  <TableCell
                    className="w-36 text-left font-mono tabular-nums p-1 h-[46px]"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <InlineEditableCell
                      personId={person.id}
                      field="phone"
                      value={person.phone}
                      canEdit={canEdit && !isArchived}
                      align="left"
                      placeholder="—"
                      onSuccess={(newVal) =>
                        onPersonUpdated?.(person.id, { phone: newVal })
                      }
                    />
                  </TableCell>

                  {/* 8. পিতার নাম (Father's Name - Inline Editable) */}
                  <TableCell
                    className="w-36 text-left p-1 h-[46px]"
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
                    className="w-36 text-left p-1 h-[46px]"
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

                  {/* 10. ডসিয়ার দেখুন (Keyboard-Accessible Spotlight Dossier Trigger) */}
                  <TableCell
                    className="w-11 p-0 text-center h-[46px]"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <button
                      type="button"
                      onClick={() => onView(person)}
                      aria-label={
                        locale === "en"
                          ? `Inspect dossier for ${person.fullName}`
                          : `${person.fullName} এর বিস্তারিত ডসিয়ার দেখুন`
                      }
                      title={
                        locale === "en"
                          ? "Open Dossier"
                          : "বিস্তারিত ডসিয়ার খুলুন"
                      }
                      className="inline-flex size-7 items-center justify-center rounded-sm text-muted-foreground/70 hover:text-foreground hover:bg-muted focus-visible:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring transition-colors cursor-pointer"
                    >
                      <EyeIcon className="size-3.5" aria-hidden="true" />
                    </button>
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
                      <EyeIcon className="size-3.5 text-muted-foreground" />
                      <span>
                        {locale === "en" ? "Open Dossier" : "বিস্তারিত ডসিয়ার দেখুন"}
                      </span>
                    </ContextMenuItem>
                    {canEdit && !isArchived && (
                      <ContextMenuItem
                        onClick={() => onEdit(person)}
                        className="cursor-pointer gap-2"
                      >
                        <EditIcon className="size-3.5 text-muted-foreground" />
                        <span>
                          {locale === "en" ? "Edit Full Form" : "ফর্মে সম্পাদনা করুন"}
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
                        <CopyIcon className="size-3.5 text-muted-foreground" />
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
                        <AwardIcon className="size-3.5 text-muted-foreground" />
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
                        <PhoneIcon className="size-3.5 text-muted-foreground" />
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
                          <MembersIcon className="size-3.5 text-muted-foreground shrink-0" />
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
                          <ArchiveIcon className="size-3.5" />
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
            </>
          )}
        </TableBody>
      </Table>
    </div>
  );
}
