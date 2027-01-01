"use client";

import { useState, useRef, useEffect, useTransition } from "react";
import { toast } from "sonner";

import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import {
  updatePersonInlineFieldAction,
  type InlineEditableField,
} from "@/features/people/actions/inline-update-action";
import {
  SpinnerIcon,
  EditIcon,
  FilterSlidersIcon,
  CheckIcon,
} from "@/lib/icons";
import {
  decomposeBadge,
  composeBadge,
  normalizeBadgeInputText,
} from "@/components/shared/prefixed-badge-input";
import { transliterateBanglaCodeInput } from "@/domain/people/code-formatter";
import { AlphanumericCodeInput } from "@/components/shared/alphanumeric-code-input";

interface InlineEditableCellProps {
  personId: string;
  field: InlineEditableField;
  value: string | null;
  canEdit?: boolean;
  className?: string;
  inputClassName?: string;
  placeholder?: string;
  align?: "left" | "center" | "right";
  badgePrefix?: string;
  onSuccess?: (newValue: string | null) => void;
  renderValue?: (value: string | null) => React.ReactNode;
}

export function InlineEditableCell({
  personId,
  field,
  value,
  canEdit = false,
  className,
  inputClassName,
  placeholder = "—",
  align = "left",
  badgePrefix,
  onSuccess,
  renderValue,
}: InlineEditableCellProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [justSaved, setJustSaved] = useState(false);
  const [currentVal, setCurrentVal] = useState<string>(value ?? "");

  const isBadgeField = field === "badgeNoOriginal" && Boolean(badgePrefix);

  const [suffix, setSuffix] = useState<string>(() => {
    if (isBadgeField && badgePrefix) {
      return decomposeBadge(value, badgePrefix).suffix;
    }
    return "";
  });

  const [isCustomMode, setIsCustomMode] = useState<boolean>(() => {
    if (isBadgeField && badgePrefix) {
      return decomposeBadge(value, badgePrefix).isCustom;
    }
    return false;
  });

  const [isPending, startTransition] = useTransition();
  const inputRef = useRef<HTMLInputElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const isSavingRef = useRef(false);

  // Sync internal state when prop changes from outside
  useEffect(() => {
    if (!isEditing) {
      setCurrentVal(value ?? "");
      if (isBadgeField && badgePrefix) {
        const decomposed = decomposeBadge(value, badgePrefix);
        setSuffix(decomposed.suffix);
        setIsCustomMode(decomposed.isCustom);
      }
    }
  }, [value, isEditing, isBadgeField, badgePrefix]);

  // Auto-focus and select text when entering edit mode
  useEffect(() => {
    if (isEditing && inputRef.current) {
      inputRef.current.focus();
      inputRef.current.select();
    }
  }, [isEditing]);

  const handleSave = () => {
    if (isSavingRef.current) return;

    let trimmed = currentVal.trim();
    if (field === "ansarId" || field === "codeNo") {
      trimmed = transliterateBanglaCodeInput(trimmed);
    } else if (isBadgeField && badgePrefix) {
      if (!isCustomMode) {
        const cleanSuffix = suffix.trim();
        trimmed = cleanSuffix ? composeBadge(cleanSuffix, badgePrefix, false) : "";
      }
    }

    const prevTrimmed = (value ?? "").trim();
    setIsEditing(false);

    // If no change, just exit
    if (trimmed === prevTrimmed) {
      return;
    }

    isSavingRef.current = true;
    startTransition(async () => {
      try {
        const res = await updatePersonInlineFieldAction({
          personId,
          field,
          value: trimmed.length > 0 ? trimmed : null,
        });

        if (res.success) {
          const savedVal = res.updatedValue ?? null;
          setCurrentVal(savedVal ?? "");
          setJustSaved(true);
          setTimeout(() => setJustSaved(false), 1400);
          if (isBadgeField && badgePrefix) {
            const decomposed = decomposeBadge(savedVal, badgePrefix);
            setSuffix(decomposed.suffix);
            setIsCustomMode(decomposed.isCustom);
          }
          onSuccess?.(savedVal);
        } else {
          toast.error(res.error || "সংরক্ষণ করতে ব্যর্থ হয়েছে");
          setCurrentVal(value ?? "");
          if (isBadgeField && badgePrefix) {
            const decomposed = decomposeBadge(value, badgePrefix);
            setSuffix(decomposed.suffix);
            setIsCustomMode(decomposed.isCustom);
          }
        }
      } finally {
        isSavingRef.current = false;
      }
    });
  };

  const navigateVertical = (direction: 1 | -1) => {
    const currentTd = (containerRef.current || inputRef.current)?.closest("td");
    const currentTr = currentTd?.closest("tr");
    const tbody = currentTr?.closest("tbody");
    if (!currentTd || !currentTr || !tbody) return false;

    const currentCells = Array.from(currentTr.children);
    const colIndex = currentCells.indexOf(currentTd);
    if (colIndex === -1) return false;

    const allRows = Array.from(tbody.children);
    const rowIndex = allRows.indexOf(currentTr);
    const targetRowIndex = rowIndex + direction;
    if (targetRowIndex < 0 || targetRowIndex >= allRows.length) return false;

    const targetTr = allRows[targetRowIndex];
    const targetTd = targetTr.children[colIndex] as HTMLElement | undefined;
    if (!targetTd) return false;

    const trigger = targetTd.querySelector<HTMLElement>("[data-inline-editable='true']");
    if (trigger) {
      requestAnimationFrame(() => {
        trigger.click();
      });
      return true;
    }
    return false;
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") {
      e.preventDefault();
      handleSave();
      navigateVertical(e.shiftKey ? -1 : 1);
    } else if (e.key === "ArrowDown") {
      e.preventDefault();
      handleSave();
      navigateVertical(1);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      handleSave();
      navigateVertical(-1);
    } else if (e.key === "Escape") {
      e.preventDefault();
      setCurrentVal(value ?? "");
      if (isBadgeField && badgePrefix) {
        const decomposed = decomposeBadge(value, badgePrefix);
        setSuffix(decomposed.suffix);
        setIsCustomMode(decomposed.isCustom);
      }
      setIsEditing(false);
    } else if (e.key === "Tab") {
      e.preventDefault();
      handleSave();

      const direction = e.shiftKey ? -1 : 1;
      const currentWrapper = (containerRef.current || inputRef.current)?.closest(
        "[data-inline-cell-wrapper]"
      );
      const table = (containerRef.current || inputRef.current)?.closest("table");
      if (table && currentWrapper) {
        const allWrappers = Array.from(
          table.querySelectorAll<HTMLElement>("[data-inline-cell-wrapper]")
        );
        const currentIndex = allWrappers.indexOf(currentWrapper as HTMLElement);
        const targetIndex = currentIndex + direction;
        if (targetIndex >= 0 && targetIndex < allWrappers.length) {
          const targetWrapper = allWrappers[targetIndex];
          requestAnimationFrame(() => {
            const trigger =
              targetWrapper.querySelector<HTMLElement>(
                "[data-inline-editable='true']"
              ) || targetWrapper;
            trigger.click();
          });
        }
      }
    }
  };

  const toggleCustomMode = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!badgePrefix) return;

    const nextCustom = !isCustomMode;
    setIsCustomMode(nextCustom);

    if (nextCustom) {
      const full = composeBadge(suffix, badgePrefix, false);
      setCurrentVal(full);
    } else {
      const decomposed = decomposeBadge(currentVal, badgePrefix);
      setSuffix(decomposed.suffix);
      setCurrentVal(composeBadge(decomposed.suffix, badgePrefix, false));
    }

    setTimeout(() => {
      inputRef.current?.focus();
      inputRef.current?.select();
    }, 0);
  };

  const handleSuffixChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const raw = e.target.value;
    if (!badgePrefix || isCustomMode) {
      setCurrentVal(raw);
    } else {
      const normalized = normalizeBadgeInputText(raw, badgePrefix);
      setSuffix(normalized);
      setCurrentVal(composeBadge(normalized, badgePrefix, false));
    }
  };

  if (!canEdit) {
    return (
      <span
        className={cn(
          "inline-flex items-center h-7 text-[13px] w-full min-w-0",
          align === "center" && "justify-center text-center",
          align === "right" && "justify-end text-right",
          align === "left" && "justify-start text-left",
          className
        )}
      >
        <span className="truncate min-w-0">
          {renderValue ? renderValue(value) : value || placeholder}
        </span>
      </span>
    );
  }

  if (isEditing) {
    if (isBadgeField && badgePrefix) {
      return (
        <div
          ref={containerRef}
          data-inline-cell-wrapper="true"
          onBlur={(e) => {
            if (containerRef.current?.contains(e.relatedTarget as Node)) {
              return;
            }
            handleSave();
          }}
          className="relative flex items-center h-7 w-full min-w-0 rounded-sm border border-primary bg-card ring-2 ring-primary/25 overflow-hidden"
        >
          {!isCustomMode ? (
            <span className="bg-muted/70 font-mono text-xs font-semibold text-muted-foreground select-none px-1.5 border-r border-border h-full flex items-center shrink-0 tabular-nums">
              {badgePrefix}
            </span>
          ) : (
            <span className="bg-[var(--status-warning-bg)] text-[var(--status-warning)] font-medium text-xs px-1.5 border-r border-border h-full flex items-center shrink-0">
              কাস্টম
            </span>
          )}

          <input
            ref={inputRef}
            type="text"
            value={isCustomMode ? currentVal : suffix}
            disabled={isPending}
            maxLength={isCustomMode ? 20 : 4}
            onChange={handleSuffixChange}
            onKeyDown={handleKeyDown}
            placeholder={isCustomMode ? `${badgePrefix}১` : "১"}
            className={cn(
              "h-full w-full min-w-0 bg-transparent text-base sm:text-xs font-mono font-semibold px-1.5 focus:outline-none tabular-nums text-foreground",
              align === "right" ? "text-right" : align === "center" ? "text-center" : "text-left",
              inputClassName
            )}
          />

          <button
            type="button"
            tabIndex={-1}
            onClick={toggleCustomMode}
            disabled={isPending}
            title={
              isCustomMode
                ? "সাধারণ প্রিফিক্স ফরম্যাটে ফিরে যান"
                : "ব্যতিক্রমী ফরম্যাট (কাস্টম ব্যাজ)"
            }
            aria-label={
              isCustomMode
                ? "সাধারণ প্রিফিক্স ফরম্যাটে ফিরে যান"
                : "ব্যতিক্রমী ফরম্যাট (কাস্টম ব্যাজ)"
            }
            className={cn(
              "h-full px-1 flex items-center justify-center transition-colors shrink-0",
              isCustomMode
                ? "text-[var(--status-warning)]"
                : "text-muted-foreground hover:text-foreground"
            )}
          >
            <FilterSlidersIcon className="size-3" />
          </button>

          {isPending && (
            <div className="absolute right-6 top-1/2 -translate-y-1/2 pointer-events-none">
              <SpinnerIcon className="size-3 animate-spin text-primary" />
            </div>
          )}
        </div>
      );
    }

    const isCodeField = field === "ansarId" || field === "codeNo";

    return (
      <div
        data-inline-cell-wrapper="true"
        className="relative flex items-center h-7 w-full min-w-0"
      >
        {isCodeField ? (
          <AlphanumericCodeInput
            ref={inputRef}
            value={currentVal}
            disabled={isPending}
            onValueChange={setCurrentVal}
            onBlur={handleSave}
            onKeyDown={handleKeyDown}
            className={cn(
              "h-7 rounded-sm text-base sm:text-[13px] px-2 py-0 border-primary ring-2 ring-primary/25 focus-visible:ring-2 focus-visible:ring-primary/30 bg-card text-foreground w-full min-w-0 font-inherit uppercase tabular-nums",
              align === "center" && "text-center",
              align === "right" && "text-right",
              inputClassName
            )}
          />
        ) : (
          <Input
            ref={inputRef}
            type="text"
            value={currentVal}
            disabled={isPending}
            onChange={(e) => setCurrentVal(e.target.value)}
            onBlur={handleSave}
            onKeyDown={handleKeyDown}
            className={cn(
              "h-7 rounded-sm text-base sm:text-[13px] px-2 py-0 border-primary ring-2 ring-primary/25 focus-visible:ring-2 focus-visible:ring-primary/30 bg-card text-foreground w-full min-w-0 font-inherit",
              align === "center" && "text-center",
              align === "right" && "text-right",
              inputClassName
            )}
          />
        )}
        {isPending && (
          <div className="absolute right-2 top-1/2 -translate-y-1/2 pointer-events-none">
            <SpinnerIcon className="size-3 animate-spin text-primary" />
          </div>
        )}
      </div>
    );
  }

  return (
    <button
      type="button"
      data-inline-cell-wrapper="true"
      data-inline-editable="true"
      onClick={() => setIsEditing(true)}
      className={cn(
        "group/inline-cell relative flex items-center h-7 w-full min-w-0 rounded-sm border border-transparent px-2 text-[13px] cursor-pointer select-none transition-[background-color,border-color,color] duration-150 ease-out",
        justSaved
          ? "bg-[var(--status-success-bg)] border-[var(--status-success-border)] text-[var(--status-success)]"
          : "hover:bg-muted/80 hover:border-border",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
        align === "center" && "justify-center text-center",
        align === "right" && "justify-end text-right",
        align === "left" && "justify-start text-left",
        className
      )}
      title="সম্পাদনা করতে ক্লিক করুন"
    >
      <span
        className={cn(
          "truncate min-w-0",
          !currentVal && "text-muted-foreground"
        )}
      >
        {renderValue ? renderValue(currentVal) : currentVal || placeholder}
      </span>
      <span
        aria-hidden="true"
        className={cn(
          "pointer-events-none absolute top-1/2 -translate-y-1/2 flex items-center justify-center",
          align === "right" ? "left-1.5" : "right-1.5"
        )}
      >
        {isPending ? (
          <SpinnerIcon className="size-2.5 animate-spin text-primary" />
        ) : justSaved ? (
          <CheckIcon className="size-2.5 text-[var(--status-success-dot)]" />
        ) : (
          <EditIcon className="size-2.5 text-muted-foreground opacity-0 group-hover/inline-cell:opacity-75 transition-opacity" />
        )}
      </span>
    </button>
  );
}
