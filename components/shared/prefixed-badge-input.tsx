"use client";

import * as React from "react";
import { useState, useId, useEffect } from "react";

import { cn } from "@/lib/utils";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
  InputGroupButton,
} from "@/components/ui/input-group";
import { FilterSlidersIcon, CheckIcon } from "@/lib/icons";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { enToBnDigits } from "@/domain/reports/badge-type-mapper";
import { bnToEnDigits } from "@/domain/people/badge-sorter";
import { useI18n } from "@/lib/i18n";

export interface PrefixedBadgeInputProps {
  value?: string | null;
  onChange?: (val: string) => void;
  prefix?: string;
  disabled?: boolean;
  placeholder?: string;
  id?: string;
  name?: string;
  className?: string;
  onBlur?: () => void;
}

export function isBengaliText(str: string): boolean {
  return /[০-৯]/.test(str);
}

export function normalizeBadgeInputText(
  rawInput: string,
  prefix: string
): string {
  if (!rawInput) return "";

  let cleaned = rawInput.trim();
  const cleanPrefix = prefix.trim();

  // 1. If user typed/pasted with the prefix or english equivalent of prefix
  if (cleanPrefix && cleaned.startsWith(cleanPrefix)) {
    cleaned = cleaned.slice(cleanPrefix.length).trim();
  } else if (cleanPrefix) {
    const enPrefix = bnToEnDigits(cleanPrefix);
    const bnPrefix = enToBnDigits(cleanPrefix);
    if (cleaned.startsWith(enPrefix)) {
      cleaned = cleaned.slice(enPrefix.length).trim();
    } else if (cleaned.startsWith(bnPrefix)) {
      cleaned = cleaned.slice(bnPrefix.length).trim();
    }
  }

  // 2. If prefix has Bengali digits, convert ASCII numbers to Bengali digits
  if (isBengaliText(cleanPrefix)) {
    cleaned = enToBnDigits(cleaned);
  }

  return cleaned;
}

export function decomposeBadge(
  fullBadge: string | null | undefined,
  prefix: string
): { suffix: string; isCustom: boolean } {
  if (!fullBadge || !fullBadge.trim()) {
    return { suffix: "", isCustom: false };
  }

  const clean = fullBadge.trim();
  const cleanPrefix = prefix.trim();

  if (cleanPrefix && clean.startsWith(cleanPrefix)) {
    return { suffix: clean.slice(cleanPrefix.length), isCustom: false };
  }

  return { suffix: clean, isCustom: true };
}

export function composeBadge(
  suffix: string,
  prefix: string,
  isCustom: boolean
): string {
  const trimmed = suffix.trim();
  if (!trimmed) return "";
  if (isCustom) return trimmed;
  return `${prefix.trim()}${trimmed}`;
}

export function PrefixedBadgeInput({
  value = "",
  onChange,
  prefix = "১৬/",
  disabled = false,
  placeholder = "১",
  id,
  name,
  className,
  onBlur,
}: PrefixedBadgeInputProps) {
  const generatedId = useId();
  const inputId = id || generatedId;
  const { locale } = useI18n();
  const isEn = locale === "en";

  const initialDecomposed = decomposeBadge(value, prefix);
  const [isCustomMode, setIsCustomMode] = useState(initialDecomposed.isCustom);
  const [internalSuffix, setInternalSuffix] = useState(
    initialDecomposed.suffix
  );

  // Synchronize internal state if value prop changes from outside
  useEffect(() => {
    const decomposed = decomposeBadge(value, prefix);
    setIsCustomMode(decomposed.isCustom);
    setInternalSuffix(decomposed.suffix);
  }, [value, prefix]);

  const handleSuffixChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const rawVal = e.target.value;
    if (isCustomMode) {
      setInternalSuffix(rawVal);
      onChange?.(rawVal);
    } else {
      const normalized = normalizeBadgeInputText(rawVal, prefix);
      setInternalSuffix(normalized);
      onChange?.(composeBadge(normalized, prefix, false));
    }
  };

  const toggleCustomMode = () => {
    if (disabled) return;
    const nextCustom = !isCustomMode;
    setIsCustomMode(nextCustom);

    if (nextCustom) {
      // Switching to custom mode: expose full badge
      const full = composeBadge(internalSuffix, prefix, false);
      setInternalSuffix(full);
      onChange?.(full);
    } else {
      // Switching back to prefixed mode
      const decomposed = decomposeBadge(internalSuffix, prefix);
      setInternalSuffix(decomposed.suffix);
      onChange?.(composeBadge(decomposed.suffix, prefix, false));
    }
  };

  return (
    <InputGroup
      className={cn(
        "h-9 w-full rounded-md border border-input bg-card transition-[color,border-color] duration-150 focus-within:border-ring focus-within:ring-2 focus-within:ring-ring/30 overflow-hidden",
        disabled && "opacity-50 pointer-events-none cursor-not-allowed",
        className
      )}
    >
      {!isCustomMode && (
        <InputGroupAddon
          align="inline-start"
          className="bg-muted/65 font-mono text-sm font-semibold text-muted-foreground select-none px-3 border-r border-border h-full flex items-center shrink-0 tabular-nums"
        >
          {prefix}
        </InputGroupAddon>
      )}

      {isCustomMode && (
        <InputGroupAddon
          align="inline-start"
          className="bg-[var(--status-warning-bg)] text-[var(--status-warning)] font-medium text-xs px-2.5 border-r border-border h-full flex items-center shrink-0"
        >
          {isEn ? "Custom" : "কাস্টম"}
        </InputGroupAddon>
      )}

      <InputGroupInput
        id={inputId}
        name={name}
        value={internalSuffix}
        onChange={handleSuffixChange}
        onBlur={onBlur}
        placeholder={
          isCustomMode
            ? isEn
              ? "e.g., 16/1 or HQ-01"
              : "যেমন: ১৬/১ বা HQ-01"
            : placeholder
        }
        disabled={disabled}
        className="font-mono tabular-nums px-3 font-medium text-base sm:text-sm h-full"
      />

      <InputGroupAddon align="inline-end" className="pr-1.5 shrink-0">
        <Tooltip>
          <TooltipTrigger
            render={
              <InputGroupButton
                size="icon-xs"
                variant={isCustomMode ? "secondary" : "ghost"}
                onClick={toggleCustomMode}
                disabled={disabled}
                className={cn(
                  "size-7 transition-colors rounded-sm relative",
                  isCustomMode
                    ? "text-[var(--status-warning)]"
                    : "text-muted-foreground hover:text-foreground"
                )}
                aria-label={
                  isEn ? "Custom format" : "ব্যতিক্রমী ফরম্যাট (Custom Format)"
                }
              >
                <FilterSlidersIcon className="size-3.5" />
              </InputGroupButton>
            }
          />
          <TooltipContent side="top" sideOffset={6} className="text-xs">
            {isCustomMode
              ? isEn
                ? "Return to default prefix format"
                : "সাধারণ প্রিফিক্স ফরম্যাটে ফিরে যান"
              : isEn
                ? "Custom format (exception badge)"
                : "ব্যতিক্রমী ফরম্যাট (কাস্টম ব্যাজ)"}
          </TooltipContent>
        </Tooltip>
      </InputGroupAddon>
    </InputGroup>
  );
}
