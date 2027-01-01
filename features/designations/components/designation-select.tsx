"use client";

import * as React from "react";

import { cn } from "cn";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectSeparator,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { LockIcon } from "@/lib/icons";
import { getBadgeColorClass, getBadgeDotColorClass } from "@/lib/badge-colors";
import {
  isDesignationOccupiedByOther,
  isSingletonDesignationCategory,
  type DesignationOption,
} from "@/domain/designations/singleton";

export interface DesignationSelectProps {
  id?: string;
  ariaLabel?: string;
  value: string;
  onValueChange: (val: string | null) => void;
  designations: DesignationOption[];
  currentPersonId?: string | null;
  disabled?: boolean;
  placeholder?: string;
  noRoleLabel?: string;
  triggerClassName?: string;
}

function BadgeChip({ color }: { color: string }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded px-2 py-0.5 text-[11px] font-medium leading-[1.35] border select-none shrink-0",
        getBadgeColorClass(color)
      )}
    >
      <span
        aria-hidden="true"
        className={cn("size-1.5 rounded-full shrink-0", getBadgeDotColorClass(color))}
      />
      <span>{color}</span>
    </span>
  );
}

/**
 * Unified, hierarchy-grouped designation selector backed by shadcn/ui Select.
 *
 * - Groups positions into:
 *   1. Top Leadership (single-holder: Deputy Head, Assistant Deputy Head 1, 2, 3...)
 *   2. Group Leadership (multi-holder: Group Leader)
 *   3. Regular Members (Ansar / no designation)
 * - Disables occupied single-holder positions with an explicit lock + holder name.
 * - Keeps the current person's own active position enabled and labeled "বর্তমান".
 */
export function DesignationSelect({
  id,
  ariaLabel,
  value,
  onValueChange,
  designations,
  currentPersonId,
  disabled,
  placeholder = "পদবি নির্বাচন করুন",
  noRoleLabel = "আনসার (সাধারণ)",
  triggerClassName,
}: DesignationSelectProps) {
  const { singletonItems, groupLeaderItems, otherItems } = React.useMemo(() => {
    const singletons: DesignationOption[] = [];
    const leaders: DesignationOption[] = [];
    const others: DesignationOption[] = [];

    for (const d of designations) {
      if (isSingletonDesignationCategory(d.category)) {
        singletons.push(d);
      } else if (d.category === "group_leader") {
        leaders.push(d);
      } else {
        others.push(d);
      }
    }

    return {
      singletonItems: singletons,
      groupLeaderItems: leaders,
      otherItems: others,
    };
  }, [designations]);

  const selectedDesignation = React.useMemo(
    () => (value && value !== "none" ? designations.find((d) => d.id === value) : undefined),
    [designations, value]
  );

  return (
    <Select
      value={value}
      onValueChange={onValueChange}
      disabled={disabled}
    >
      <SelectTrigger
        id={id}
        aria-label={ariaLabel}
        className={cn(
          "w-full h-9 text-base sm:text-sm bg-card transition-[color,border-color] duration-150",
          triggerClassName
        )}
      >
        <SelectValue placeholder={placeholder}>
          {(val: string) => {
            if (!val || val === "none") {
              return (
                <span className="flex items-center justify-between gap-2 min-w-0 w-full">
                  <span className="truncate font-medium text-foreground">
                    {noRoleLabel}
                  </span>
                  <BadgeChip color="লাল" />
                </span>
              );
            }
            const found = designations.find((d) => d.id === val) ?? selectedDesignation;
            if (!found) {
              return <span className="text-muted-foreground">{placeholder}</span>;
            }
            return (
              <span className="flex items-center justify-between gap-2 min-w-0 w-full">
                <span className="truncate font-medium text-foreground">
                  {found.nameBn}
                </span>
                <BadgeChip color={found.badgeTypeLabel} />
              </span>
            );
          }}
        </SelectValue>
      </SelectTrigger>

      <SelectContent className="min-w-72 max-w-sm border border-border bg-popover shadow-lg">
        {singletonItems.length > 0 && (
          <SelectGroup>
            <SelectLabel className="px-2 py-1 text-xs font-medium text-muted-foreground leading-[1.55]">
              শীর্ষ নেতৃত্ব (একক পদ)
            </SelectLabel>
            {singletonItems.map((d) => {
              const occupiedByOther = isDesignationOccupiedByOther(
                d,
                currentPersonId
              );
              const isCurrentHolder =
                Boolean(currentPersonId) &&
                d.activeHolderId === currentPersonId;

              return (
                <SelectItem
                  key={d.id}
                  value={d.id}
                  disabled={occupiedByOther}
                  aria-label={
                    occupiedByOther
                      ? `${d.nameBn} (${d.badgeTypeLabel}) — নির্ধারিত: ${d.activeHolderName}`
                      : isCurrentHolder
                        ? `${d.nameBn} (${d.badgeTypeLabel}) — বর্তমান`
                        : `${d.nameBn} (${d.badgeTypeLabel}) — ফাঁকা`
                  }
                  className={cn(
                    "py-2 pr-8",
                    occupiedByOther && "opacity-60"
                  )}
                >
                  <div className="flex flex-col gap-0.5 min-w-0 w-full">
                    <div className="flex items-center justify-between gap-2 w-full">
                      <span className="flex items-center gap-1.5 min-w-0">
                        {occupiedByOther && (
                          <LockIcon
                            aria-hidden="true"
                            className="size-3 shrink-0 text-muted-foreground"
                          />
                        )}
                        <span className="truncate font-medium text-sm leading-[1.55]">
                          {d.nameBn}
                        </span>
                      </span>
                      <BadgeChip color={d.badgeTypeLabel} />
                    </div>
                    <span
                      className={cn(
                        "text-xs leading-[1.45] truncate",
                        isCurrentHolder
                          ? "text-primary font-medium"
                          : "text-muted-foreground"
                      )}
                    >
                      {occupiedByOther
                        ? `নির্ধারিত: ${d.activeHolderName}`
                        : isCurrentHolder
                          ? "বর্তমান"
                          : "ফাঁকা"}
                    </span>
                  </div>
                </SelectItem>
              );
            })}
          </SelectGroup>
        )}

        {(groupLeaderItems.length > 0 || otherItems.length > 0) &&
          singletonItems.length > 0 && <SelectSeparator />}

        {groupLeaderItems.length > 0 && (
          <SelectGroup>
            <SelectLabel className="px-2 py-1 text-xs font-medium text-muted-foreground leading-[1.55]">
              গ্রুপ নেতৃত্ব
            </SelectLabel>
            {groupLeaderItems.map((d) => (
              <SelectItem key={d.id} value={d.id} className="py-1.5 pr-8">
                <div className="flex items-center justify-between gap-3 w-full">
                  <span className="truncate font-medium text-sm leading-[1.55]">
                    {d.nameBn}
                  </span>
                  <BadgeChip color={d.badgeTypeLabel} />
                </div>
              </SelectItem>
            ))}
          </SelectGroup>
        )}

        {otherItems.length > 0 && (
          <SelectGroup>
            {otherItems.map((d) => (
              <SelectItem key={d.id} value={d.id} className="py-1.5 pr-8">
                <div className="flex items-center justify-between gap-3 w-full">
                  <span className="truncate font-medium text-sm leading-[1.55]">
                    {d.nameBn}
                  </span>
                  <BadgeChip color={d.badgeTypeLabel} />
                </div>
              </SelectItem>
            ))}
          </SelectGroup>
        )}

        <SelectSeparator />

        <SelectGroup>
          <SelectLabel className="px-2 py-1 text-xs font-medium text-muted-foreground leading-[1.55]">
            সাধারণ সদস্য
          </SelectLabel>
          <SelectItem value="none" className="py-1.5 pr-8">
            <div className="flex items-center justify-between gap-3 w-full">
              <span className="truncate font-medium text-sm leading-[1.55]">
                {noRoleLabel}
              </span>
              <BadgeChip color="লাল" />
            </div>
          </SelectItem>
        </SelectGroup>
      </SelectContent>
    </Select>
  );
}
