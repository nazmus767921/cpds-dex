"use client";

import { useState, useEffect, useMemo, useRef, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  SearchIcon,
  CloseIcon,
  SpinnerIcon,
  UserAddIcon,
  MembersIcon,
} from "@/lib/icons";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { useRangeSelection } from "@/hooks/use-range-selection";
import { SelectionHeaderMenu } from "@/components/shared/selection-header-menu";
import {
  addMembersToGroupAction,
  removeMemberFromGroupAction,
  searchEligibleMembersAction,
} from "../actions/group-actions";
import type { CandidateLeader } from "./create-group-dialog";
import { enToBnDigits } from "@/domain/reports/badge-type-mapper";
import { useI18n } from "@/lib/i18n";
import { formatBangladeshiPhone } from "@/domain/people/phone";
import { cn } from "@/lib/utils";

interface AddMemberDialogProps {
  groupId: string;
  eligibleCandidates: CandidateLeader[];
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const DEFAULT_VISIBLE_LIMIT = 15;

export function AddMemberDialog({
  groupId,
  eligibleCandidates,
  open,
  onOpenChange,
}: AddMemberDialogProps) {
  const router = useRouter();
  const { t, locale } = useI18n();
  const isEn = locale === "en";
  const formatNum = (n: number) => (isEn ? String(n) : enToBnDigits(n));

  const [selectedPersons, setSelectedPersons] = useState<CandidateLeader[]>([]);
  const [isPending, startTransition] = useTransition();
  const shiftKeyRef = useRef(false);
  const searchInputRef = useRef<HTMLInputElement>(null);

  const [query, setQuery] = useState("");
  const [searchResults, setSearchResults] = useState<CandidateLeader[]>([]);
  const [isSearching, setIsSearching] = useState(false);

  const trimmedQuery = query.trim();

  const candidates = useMemo(
    () =>
      trimmedQuery
        ? searchResults
        : eligibleCandidates.slice(0, DEFAULT_VISIBLE_LIMIT),
    [trimmedQuery, searchResults, eligibleCandidates]
  );

  const visibleIds = useMemo(() => candidates.map((c) => c.id), [candidates]);
  const selectedIds = useMemo(
    () => selectedPersons.map((p) => p.id),
    [selectedPersons]
  );

  const candidateLookup = useMemo(() => {
    const map = new Map<string, CandidateLeader>();
    for (const p of selectedPersons) map.set(p.id, p);
    for (const c of eligibleCandidates) map.set(c.id, c);
    for (const c of searchResults) map.set(c.id, c);
    return map;
  }, [selectedPersons, eligibleCandidates, searchResults]);

  const handleSelectionChange = (nextIds: string[]) => {
    const nextPersons: CandidateLeader[] = [];
    for (const id of nextIds) {
      const person = candidateLookup.get(id);
      if (person) nextPersons.push(person);
    }
    setSelectedPersons(nextPersons);
  };

  const selection = useRangeSelection({
    visibleIds,
    selectedIds,
    onSelectionChange: handleSelectionChange,
  });

  // Debounced server search with stale-response protection
  useEffect(() => {
    if (!trimmedQuery) {
      setSearchResults([]);
      setIsSearching(false);
      return;
    }

    let cancelled = false;
    setIsSearching(true);
    const timer = setTimeout(async () => {
      try {
        const results = await searchEligibleMembersAction({
          groupId,
          query: trimmedQuery,
          limit: DEFAULT_VISIBLE_LIMIT,
        });
        if (!cancelled && results.success && results.data) {
          setSearchResults(results.data);
        }
      } catch (err) {
        if (!cancelled) {
          console.error("Search failed:", err);
          toast.error(
            isEn
              ? "Failed to search Ansars. Please try again."
              : "আনসার অনুসন্ধান ব্যর্থ হয়েছে। অনুগ্রহ করে আবার চেষ্টা করুন।"
          );
        }
      } finally {
        if (!cancelled) {
          setIsSearching(false);
        }
      }
    }, 250);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [groupId, trimmedQuery, isEn]);

  const removeCandidate = (personId: string) => {
    setSelectedPersons((prev) => prev.filter((p) => p.id !== personId));
  };

  const handleClearSearch = () => {
    setQuery("");
    setSearchResults([]);
    searchInputRef.current?.focus();
  };

  const handleSubmit = () => {
    if (selectedPersons.length === 0) return;

    const personsToAdd = [...selectedPersons];
    startTransition(async () => {
      const personIds = personsToAdd.map((p) => p.id);
      const result = await addMembersToGroupAction({
        groupId,
        personIds,
      });

      if (result.success && result.data) {
        const addedMembershipIds = result.data.membershipIds;
        const count = personsToAdd.length;
        const msg = isEn
          ? count === 1
            ? `${personsToAdd[0].fullName} added to group`
            : `${count} Ansars added to group`
          : count === 1
            ? `${personsToAdd[0].fullName} গ্রুপে যুক্ত হয়েছেন`
            : `${enToBnDigits(count)} জন আনসার গ্রুপে যুক্ত হয়েছেন`;

        toast.success(msg, {
          action: {
            label: isEn ? "Undo" : "পূর্বাবস্থা",
            onClick: async () => {
              for (const mId of addedMembershipIds) {
                await removeMemberFromGroupAction({
                  groupId,
                  membershipId: mId,
                });
              }
              toast.success(
                isEn
                  ? "Ansar addition undone"
                  : "আনসার সংযোজন পূর্বাবস্থায় ফিরিয়ে আনা হয়েছে"
              );
              router.refresh();
            },
          },
        });

        setSelectedPersons([]);
        setQuery("");
        setSearchResults([]);
        onOpenChange(false);
        router.refresh();
      } else {
        toast.error(
          (result as { error?: string }).error ||
            (isEn ? "Failed to add Ansars" : "আনসার যোগ করতে ব্যর্থ হয়েছে")
        );
      }
    });
  };

  const handleClose = (newOpen: boolean) => {
    if (!newOpen) {
      setSelectedPersons([]);
      setQuery("");
      setSearchResults([]);
    }
    onOpenChange(newOpen);
  };

  const totalEligible = eligibleCandidates.length;
  const hasMoreUnshown = !trimmedQuery && totalEligible > candidates.length;

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="w-[calc(100%-1.5rem)] sm:max-w-[540px] p-0 gap-0 overflow-hidden bg-card">
        {/* Header */}
        <DialogHeader className="px-5 pt-5 pb-3.5 gap-1">
          <div className="flex items-start justify-between gap-3">
            <div className="space-y-0.5 min-w-0">
              <DialogTitle className="flex items-center gap-2 text-base font-semibold leading-snug text-foreground">
                <UserAddIcon
                  className="size-4.5 shrink-0 text-primary"
                  strokeWidth={2}
                  aria-hidden="true"
                />
                <span className="truncate">{t.groupDetails.addAnsar}</span>
              </DialogTitle>
              <DialogDescription className="text-xs leading-relaxed text-muted-foreground">
                {t.groups.unassignedMembers}
              </DialogDescription>
            </div>
            <span className="shrink-0 pt-0.5 text-xs font-medium text-muted-foreground tabular-nums">
              {trimmedQuery
                ? isSearching
                  ? t.command.searching
                  : isEn
                    ? `${formatNum(candidates.length)} found`
                    : `${formatNum(candidates.length)} জন পাওয়া গেছে`
                : isEn
                  ? `${formatNum(totalEligible)} available`
                  : `${formatNum(totalEligible)} জন উপলব্ধ`}
            </span>
          </div>
        </DialogHeader>

        {/* SearchIcon Input */}
        <div className="px-5 pb-3">
          <div className="relative flex items-center">
            <SearchIcon
              className="pointer-events-none absolute left-3 size-4 text-muted-foreground"
              aria-hidden="true"
            />
            <Input
              ref={searchInputRef}
              placeholder={t.people.searchPlaceholder}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className="h-9 pl-9 pr-9 text-base sm:text-sm bg-background border-border"
              aria-label={t.people.searchPlaceholder}
              autoFocus
            />
            {isSearching ? (
              <SpinnerIcon
                className="pointer-events-none absolute right-3 size-4 animate-spin text-muted-foreground"
                aria-hidden="true"
              />
            ) : query.length > 0 ? (
              <button
                type="button"
                onClick={handleClearSearch}
                aria-label={isEn ? "Clear search" : "অনুসন্ধান মুছুন"}
                className="absolute right-1.5 inline-flex size-6 items-center justify-center rounded-sm text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <CloseIcon className="size-3.5" />
              </button>
            ) : null}
          </div>
        </div>

        {/* Selected Candidates Tray */}
        {selectedPersons.length > 0 && (
          <div className="px-5 pb-3">
            <div className="rounded-md border border-border/80 bg-muted/35 p-2">
              <div className="flex items-center justify-between gap-2 pb-1.5 px-0.5 text-xs">
                <span className="font-medium text-muted-foreground tabular-nums">
                  {isEn
                    ? `Selected (${formatNum(selectedPersons.length)})`
                    : `নির্বাচিত (${formatNum(selectedPersons.length)})`}
                </span>
                <button
                  type="button"
                  onClick={selection.clearAll}
                  className="text-xs font-medium text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-sm px-1"
                >
                  {isEn ? "Clear all" : "সব মুছুন"}
                </button>
              </div>
              <div className="flex flex-wrap gap-1.5 max-h-20 overflow-y-auto">
                {selectedPersons.map((p) => (
                  <Badge
                    key={p.id}
                    variant="secondary"
                    className="gap-1 pl-2 pr-1 py-0.5 h-6 text-xs font-normal bg-card border border-border/80 text-foreground"
                  >
                    <span className="font-medium max-w-[160px] truncate">
                      {p.fullName}
                    </span>
                    {p.badgeNoOriginal && (
                      <span className="font-mono tabular-nums text-muted-foreground">
                        {p.badgeNoOriginal}
                      </span>
                    )}
                    <button
                      type="button"
                      onClick={() => removeCandidate(p.id)}
                      className="ml-0.5 inline-flex size-4 items-center justify-center rounded-sm text-muted-foreground transition-colors hover:bg-muted hover:text-destructive focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                      aria-label={`${t.common.delete} ${p.fullName}`}
                    >
                      <CloseIcon className="size-3" />
                    </button>
                  </Badge>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Fused Hairline List Frame */}
        <div className="border-t border-b border-border bg-background">
          {/* Toolbar Row — checkbox aligned at px-5 with row checkboxes below */}
          <div className="flex items-center justify-between gap-2 px-5 py-2 bg-muted/40 border-b border-border/80 text-xs">
            <div className="flex items-center">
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
                locale={isEn ? "en" : "bn"}
                disabled={isSearching || candidates.length === 0}
                ariaLabel={
                  isEn
                    ? "Select all visible Ansars"
                    : "দৃশ্যমান সকল আনসার নির্বাচন করুন"
                }
              />
              {/* ml-6 clears SelectionHeaderMenu's absolute-positioned chevron trigger */}
              <button
                type="button"
                onClick={selection.toggleAllVisible}
                disabled={isSearching || candidates.length === 0}
                className="ml-6 font-medium text-foreground transition-colors hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-sm disabled:pointer-events-none disabled:opacity-50"
              >
                {selection.allVisibleSelected && candidates.length > 0
                  ? t.groupDetails.deselectAll
                  : t.groupDetails.selectAll}
              </button>
            </div>

            {selection.selectedIds.length > 0 ? (
              <span className="text-muted-foreground font-medium tabular-nums">
                {isEn
                  ? `${formatNum(selection.selectedIds.length)} selected`
                  : `${formatNum(selection.selectedIds.length)} জন নির্বাচিত`}
                {selection.hiddenSelectedCount > 0
                  ? isEn
                    ? ` (${formatNum(selection.visibleSelectedCount)} shown)`
                    : ` (${formatNum(selection.visibleSelectedCount)} দৃশ্যমান)`
                  : ""}
              </span>
            ) : candidates.length > 1 ? (
              <span className="hidden sm:inline text-muted-foreground/80">
                {isEn ? "Shift+click for range" : "রেঞ্জের জন্য Shift+ক্লিক"}
              </span>
            ) : null}
          </div>

          <Command shouldFilter={false} className="rounded-none bg-transparent">
            <CommandList className="max-h-[300px] overflow-y-auto p-0 [scrollbar-width:thin]">
              {isSearching ? (
                <div className="flex items-center justify-center py-12 px-5 text-xs text-muted-foreground gap-2">
                  <SpinnerIcon className="size-4 animate-spin text-primary" />
                  <span>{t.command.searching}</span>
                </div>
              ) : candidates.length === 0 ? (
                <CommandEmpty className="py-10 px-5 text-center">
                  <div className="flex flex-col items-center gap-2">
                    <MembersIcon
                      className="size-5 text-muted-foreground/60"
                      aria-hidden="true"
                    />
                    <p className="text-sm font-medium text-foreground">
                      {trimmedQuery
                        ? t.command.notFound
                        : isEn
                          ? "No unassigned Ansars available"
                          : "কোনো গ্রুপবিহীন আনসার নেই"}
                    </p>
                    <p className="text-xs text-muted-foreground leading-relaxed max-w-xs">
                      {trimmedQuery
                        ? isEn
                          ? "Try a different name, badge number, phone, or Ansar ID."
                          : "ভিন্ন নাম, ব্যাজ নম্বর, ফোন বা আনসার আইডি দিয়ে চেষ্টা করুন।"
                        : isEn
                          ? "All active eligible Ansars are already assigned to groups."
                          : "সকল যোগ্য সক্রিয় আনসার ইতিমধ্যে গ্রুপে যুক্ত আছেন।"}
                    </p>
                    {trimmedQuery && (
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={handleClearSearch}
                        className="mt-1 h-7 text-xs"
                      >
                        {isEn ? "Clear search" : "অনুসন্ধান মুছুন"}
                      </Button>
                    )}
                  </div>
                </CommandEmpty>
              ) : (
                <CommandGroup className="p-0">
                  {candidates.map((c, idx) => {
                    const isSelected = selection.selectedSet.has(c.id);
                    return (
                      <CommandItem
                        key={c.id}
                        value={c.id}
                        onSelect={() => {
                          selection.toggleRow(c.id, idx, shiftKeyRef.current);
                          shiftKeyRef.current = false;
                        }}
                        className={cn(
                          "relative flex items-center gap-3.5 px-5 py-2.5 rounded-none border-b border-border/50 last:border-b-0 cursor-pointer transition-colors select-none",
                          isSelected
                            ? "bg-primary/[0.06] hover:bg-primary/[0.09] data-selected:bg-primary/[0.10] before:absolute before:inset-y-0 before:left-0 before:w-0.5 before:bg-primary"
                            : "bg-transparent hover:bg-muted/50 data-selected:bg-muted/70"
                        )}
                      >
                        {/* Checkbox — aligned at px-5 with header checkbox */}
                        <span
                          className="inline-flex items-center justify-center shrink-0"
                          onClick={(e) => e.stopPropagation()}
                          onPointerDown={(e) => {
                            shiftKeyRef.current = e.shiftKey;
                          }}
                          onKeyDown={(e) => {
                            shiftKeyRef.current = e.shiftKey;
                          }}
                        >
                          <Checkbox
                            checked={isSelected}
                            onCheckedChange={() => {
                              selection.toggleRow(
                                c.id,
                                idx,
                                shiftKeyRef.current
                              );
                              shiftKeyRef.current = false;
                            }}
                            aria-label={
                              isEn
                                ? `Select ${c.fullName}`
                                : `${c.fullName} নির্বাচন করুন`
                            }
                          />
                        </span>

                        {/* Member Details */}
                        <div className="flex-1 min-w-0 space-y-0.5">
                          <div className="flex items-center justify-between gap-2">
                            <span
                              title={c.fullName}
                              className="text-sm font-medium leading-snug text-foreground truncate"
                            >
                              {c.fullName}
                            </span>
                            {c.badgeNoOriginal && (
                              <Badge
                                variant="outline"
                                className="font-mono tabular-nums text-xs font-medium px-1.5 py-0 h-5 shrink-0 bg-muted/40 border-border text-foreground"
                              >
                                {c.badgeNoOriginal}
                              </Badge>
                            )}
                          </div>

                          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-muted-foreground font-mono tabular-nums">
                            <span>
                              {c.phone ? formatBangladeshiPhone(c.phone) : "—"}
                            </span>
                            {c.ansarId && (
                              <>
                                <span
                                  className="text-border select-none"
                                  aria-hidden="true"
                                >
                                  ·
                                </span>
                                <span className="truncate">
                                  {t.common.id}: {c.ansarId}
                                </span>
                              </>
                            )}
                          </div>
                        </div>
                      </CommandItem>
                    );
                  })}
                </CommandGroup>
              )}
            </CommandList>
          </Command>

          {/* Honest truncation indicator when more unassigned Ansars exist */}
          {hasMoreUnshown && !isSearching && (
            <div className="px-5 py-2 bg-muted/25 border-t border-border/60 text-xs text-muted-foreground tabular-nums">
              {isEn
                ? `Showing first ${formatNum(candidates.length)} of ${formatNum(totalEligible)} — search to find others`
                : `মোট ${formatNum(totalEligible)} জনের মধ্যে প্রথম ${formatNum(candidates.length)} জন দেখানো হচ্ছে — বাকিদের খুঁজতে সার্চ করুন`}
            </div>
          )}
        </div>

        {/* Grounded Footer */}
        <DialogFooter className="flex flex-row items-center justify-between gap-3 px-5 py-3.5 bg-muted/20">
          <span className="hidden sm:inline text-xs text-muted-foreground tabular-nums truncate">
            {selectedPersons.length > 0
              ? isEn
                ? `${formatNum(selectedPersons.length)} ready to add`
                : `${formatNum(selectedPersons.length)} জন যোগ করার জন্য প্রস্তুত`
              : isEn
                ? "Select one or more Ansars"
                : "এক বা একাধিক আনসার নির্বাচন করুন"}
          </span>

          <div className="flex items-center justify-end gap-2.5 ml-auto">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => handleClose(false)}
              disabled={isPending}
              className="motion-safe:active:scale-[0.96] transition-transform"
            >
              {t.common.cancel}
            </Button>
            <Button
              type="button"
              size="sm"
              onClick={handleSubmit}
              disabled={selectedPersons.length === 0 || isPending}
              className="gap-1.5 motion-safe:active:scale-[0.96] transition-transform"
            >
              {isPending ? (
                <SpinnerIcon className="size-4 animate-spin" />
              ) : (
                <UserAddIcon className="size-4" />
              )}
              <span className="tabular-nums">
                {selectedPersons.length > 0
                  ? isEn
                    ? `Add (${formatNum(selectedPersons.length)})`
                    : `${formatNum(selectedPersons.length)} ${t.common.personCount} ${t.common.add}`
                  : t.common.add}
              </span>
            </Button>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
