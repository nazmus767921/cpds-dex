"use client";

import { useMemo, useRef, useState } from "react";
import {
  SlidingPill,
  useSlidingIndicator,
} from "@/components/ui/sliding-highlight";
import { SPRING_GLIDE } from "@/lib/motion";

import { Checkbox } from "@/components/ui/checkbox";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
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
  CheckSquareIcon,
  ChevronDownIcon,
  ListOrderedIcon,
  RepeatIcon,
  CloseIcon,
} from "@/lib/icons";
import {
  Popover,
  PopoverContent,
  PopoverDescription,
  PopoverHeader,
  PopoverTitle,
} from "@/components/ui/popover";
import { cn } from "@/lib/utils";
import { enToBnDigits } from "@/domain/reports/badge-type-mapper";
import {
  computeRangeIds,
  parseLocalizedPositiveInt,
  type SelectionApplyMode,
} from "@/lib/selection";

interface SelectionHeaderMenuProps {
  visibleIds: readonly string[];
  totalSelectedCount: number;
  visibleSelectedCount: number;
  allVisibleSelected: boolean;
  someVisibleSelected: boolean;
  onToggleAllVisible: () => void;
  onSelectAllVisible: () => void;
  onInvertVisible: () => void;
  onClearAll: () => void;
  onApplyInterval: (
    from1Based: number,
    to1Based: number,
    step: number,
    mode: SelectionApplyMode
  ) => void;
  locale?: "bn" | "en";
  disabled?: boolean;
  ariaLabel?: string;
}

export function SelectionHeaderMenu({
  visibleIds,
  totalSelectedCount,
  visibleSelectedCount,
  allVisibleSelected,
  someVisibleSelected,
  onToggleAllVisible,
  onSelectAllVisible,
  onInvertVisible,
  onClearAll,
  onApplyInterval,
  locale = "bn",
  disabled = false,
  ariaLabel,
}: SelectionHeaderMenuProps) {
  const isEn = locale === "en";
  const anchorRef = useRef<HTMLDivElement>(null);
  const [popoverOpen, setPopoverOpen] = useState(false);
  const [fromInput, setFromInput] = useState("1");
  const [toInput, setToInput] = useState(() =>
    String(Math.min(visibleIds.length || 1, 10))
  );
  const [stepInput, setStepInput] = useState("1");
  const [mode, setMode] = useState<SelectionApplyMode>("add");
  const {
    setContainer: setModeContainer,
    activeRect: modeActiveRect,
    hasPositionedActive: modeActiveReady,
  } = useSlidingIndicator<SelectionApplyMode>(mode, [popoverOpen]);

  const visibleCount = visibleIds.length;

  const parsedFrom = parseLocalizedPositiveInt(fromInput);
  const parsedTo = parseLocalizedPositiveInt(toInput);
  const parsedStep = stepInput.trim() === "" ? 1 : parseLocalizedPositiveInt(stepInput);

  const previewCount = useMemo(() => {
    if (parsedFrom === null || parsedTo === null || parsedStep === null) {
      return 0;
    }
    return computeRangeIds(visibleIds, parsedFrom, parsedTo, parsedStep).length;
  }, [visibleIds, parsedFrom, parsedTo, parsedStep]);

  const canApply =
    visibleCount > 0 &&
    parsedFrom !== null &&
    parsedTo !== null &&
    parsedStep !== null &&
    previewCount > 0;

  const formatNum = (n: number) => (isEn ? String(n) : enToBnDigits(n));

  function openRangePopover() {
    setFromInput(isEn ? "1" : enToBnDigits(1));
    const defaultEnd = Math.min(visibleCount, 10) || 1;
    setToInput(isEn ? String(defaultEnd) : enToBnDigits(defaultEnd));
    setStepInput(isEn ? "1" : enToBnDigits(1));
    setMode("add");
    setPopoverOpen(true);
  }

  function handleApply(e: React.FormEvent) {
    e.preventDefault();
    if (!canApply || parsedFrom === null || parsedTo === null || parsedStep === null) {
      return;
    }
    onApplyInterval(parsedFrom, parsedTo, parsedStep, mode);
    setPopoverOpen(false);
  }

  return (
    <div
      ref={anchorRef}
      className="relative inline-flex items-center justify-center select-none"
    >
      <Checkbox
        checked={allVisibleSelected}
        indeterminate={someVisibleSelected && !allVisibleSelected}
        onCheckedChange={onToggleAllVisible}
        disabled={disabled || visibleCount === 0}
        aria-label={
          ariaLabel ??
          (isEn ? "Select all visible rows" : "দৃশ্যমান সকল সারি নির্বাচন করুন")
        }
      />

      <Popover open={popoverOpen} onOpenChange={setPopoverOpen}>
        <DropdownMenu>
          <DropdownMenuTrigger
            render={
              <button
                type="button"
                disabled={disabled || visibleCount === 0}
                aria-label={
                  isEn ? "Selection options" : "নির্বাচন বিকল্পসমূহ"
                }
                className={cn(
                  "absolute left-full top-1/2 ml-0.5 -translate-y-1/2 inline-flex h-5 w-4 items-center justify-center rounded-sm text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-40"
                )}
              >
                <ChevronDownIcon className="size-3" />
              </button>
            }
          />
          <DropdownMenuContent align="start" className="w-56">
            <DropdownMenuGroup>
              <DropdownMenuLabel className="flex items-center justify-between gap-2 text-xs">
                <span>{isEn ? "Selection" : "নির্বাচন"}</span>
                <span className="font-mono tabular-nums text-muted-foreground">
                  {formatNum(visibleSelectedCount)}/{formatNum(visibleCount)}
                </span>
              </DropdownMenuLabel>
              <DropdownMenuItem
                onClick={onSelectAllVisible}
                disabled={visibleCount === 0 || allVisibleSelected}
                className="gap-2 text-xs"
              >
                <CheckSquareIcon className="size-3.5 text-muted-foreground" />
                <span>
                  {isEn
                    ? `Select all visible (${formatNum(visibleCount)})`
                    : `দৃশ্যমান সব নির্বাচন (${formatNum(visibleCount)})`}
                </span>
              </DropdownMenuItem>
              <DropdownMenuItem
                onClick={openRangePopover}
                disabled={visibleCount === 0}
                className="gap-2 text-xs"
              >
                <ListOrderedIcon className="size-3.5 text-muted-foreground" />
                <span>
                  {isEn ? "Select range / interval…" : "রেঞ্জ / ব্যবধান নির্বাচন…"}
                </span>
              </DropdownMenuItem>
              <DropdownMenuItem
                onClick={onInvertVisible}
                disabled={visibleCount === 0}
                className="gap-2 text-xs"
              >
                <RepeatIcon className="size-3.5 text-muted-foreground" />
                <span>
                  {isEn ? "Invert visible selection" : "দৃশ্যমান নির্বাচন উল্টান"}
                </span>
              </DropdownMenuItem>
            </DropdownMenuGroup>
            <DropdownMenuSeparator />
            <DropdownMenuGroup>
              <DropdownMenuItem
                onClick={onClearAll}
                disabled={totalSelectedCount === 0}
                className="gap-2 text-xs text-destructive focus:text-destructive"
              >
                <CloseIcon className="size-3.5" />
                <span>
                  {isEn
                    ? `Clear selection (${formatNum(totalSelectedCount)})`
                    : `নির্বাচন বাতিল (${formatNum(totalSelectedCount)})`}
                </span>
              </DropdownMenuItem>
            </DropdownMenuGroup>
          </DropdownMenuContent>
        </DropdownMenu>

        <PopoverContent
          anchor={anchorRef}
          align="start"
          sideOffset={8}
          className="w-72 p-3.5"
        >
          <form onSubmit={handleApply} className="space-y-3">
            <PopoverHeader className="gap-0.5">
              <PopoverTitle>
                {isEn ? "Select range / interval" : "রেঞ্জ / ব্যবধান নির্বাচন"}
              </PopoverTitle>
              <PopoverDescription className="text-xs leading-relaxed">
                {isEn
                  ? `Visible rows: 1–${formatNum(visibleCount)}. Shift+click also selects ranges.`
                  : `দৃশ্যমান সারি: ১–${formatNum(visibleCount)}। শিফট+ক্লিকেও রেঞ্জ নির্বাচন করা যায়।`}
              </PopoverDescription>
            </PopoverHeader>

            <div className="grid grid-cols-3 gap-2">
              <div className="space-y-1">
                <Label htmlFor="sel-range-from" className="text-xs text-muted-foreground">
                  {isEn ? "From" : "শুরু"}
                </Label>
                <Input
                  id="sel-range-from"
                  type="text"
                  inputMode="numeric"
                  value={fromInput}
                  onChange={(e) => setFromInput(e.target.value)}
                  placeholder="1"
                  className="h-8 text-base sm:text-sm font-mono tabular-nums"
                  autoFocus
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor="sel-range-to" className="text-xs text-muted-foreground">
                  {isEn ? "To" : "শেষ"}
                </Label>
                <Input
                  id="sel-range-to"
                  type="text"
                  inputMode="numeric"
                  value={toInput}
                  onChange={(e) => setToInput(e.target.value)}
                  placeholder={formatNum(Math.min(visibleCount, 10) || 1)}
                  className="h-8 text-base sm:text-sm font-mono tabular-nums"
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor="sel-range-step" className="text-xs text-muted-foreground">
                  {isEn ? "Step" : "ব্যবধান"}
                </Label>
                <Input
                  id="sel-range-step"
                  type="text"
                  inputMode="numeric"
                  value={stepInput}
                  onChange={(e) => setStepInput(e.target.value)}
                  placeholder="1"
                  className="h-8 text-base sm:text-sm font-mono tabular-nums"
                />
              </div>
            </div>

            <div className="space-y-1">
              <span className="text-xs text-muted-foreground">
                {isEn ? "Apply mode" : "প্রয়োগ পদ্ধতি"}
              </span>
              <div
                ref={setModeContainer}
                role="group"
                aria-label={isEn ? "Selection apply mode" : "নির্বাচন প্রয়োগ পদ্ধতি"}
                className="relative grid grid-cols-3 rounded-md border border-border bg-muted/60 p-0.5 gap-0.5"
              >
                <SlidingPill
                  rect={modeActiveRect}
                  ready={modeActiveReady}
                  transition={SPRING_GLIDE}
                  className="rounded-sm bg-primary/15"
                />
                {(
                  [
                    { key: "add", en: "Add", bn: "যোগ" },
                    { key: "replace", en: "Replace", bn: "প্রতিস্থাপন" },
                    { key: "remove", en: "Remove", bn: "বাদ" },
                  ] as const
                ).map((option) => (
                  <button
                    key={option.key}
                    data-sliding-key={option.key}
                    type="button"
                    onClick={() => setMode(option.key)}
                    aria-pressed={mode === option.key}
                    className={cn(
                      "relative z-10 rounded-sm px-2 py-1 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                      mode === option.key
                        ? "text-primary duration-150 delay-80"
                        : "text-muted-foreground hover:text-foreground duration-150 delay-0"
                    )}
                  >
                    {isEn ? option.en : option.bn}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex items-center justify-between gap-2 pt-1 border-t border-border">
              <span className="text-xs text-muted-foreground tabular-nums">
                {isEn
                  ? `${formatNum(previewCount)} row(s) matched`
                  : `${formatNum(previewCount)} টি সারি মিলবে`}
              </span>
              <div className="flex items-center gap-1.5">
                <Button
                  type="button"
                  variant="ghost"
                  size="xs"
                  onClick={() => setPopoverOpen(false)}
                >
                  {isEn ? "Cancel" : "বাতিল"}
                </Button>
                <Button type="submit" size="xs" disabled={!canApply}>
                  {isEn ? "Apply" : "প্রয়োগ করুন"}
                </Button>
              </div>
            </div>
          </form>
        </PopoverContent>
      </Popover>
    </div>
  );
}
