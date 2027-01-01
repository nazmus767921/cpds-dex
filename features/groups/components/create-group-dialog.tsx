"use client";

import { useState, useEffect, useTransition, useMemo, useRef, useCallback } from "react";
import { useRouter } from "next/navigation";

import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Alert, AlertDescription } from "@/components/ui/alert";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  AddIcon,
  SearchIcon,
  CheckIcon,
  ErrorCircleIcon,
  CloseIcon,
  MembersIcon,
  UserIcon,
  ArrowRightIcon,
  ChevronRightIcon,
  SpinnerIcon,
  UserAddIcon,
} from "@/lib/icons";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { useRangeSelection } from "@/hooks/use-range-selection";
import { SelectionHeaderMenu } from "@/components/shared/selection-header-menu";
import { enToBnDigits } from "@/domain/reports/badge-type-mapper";
import { formatBangladeshiPhone } from "@/domain/people/phone";
import { useI18n } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import {
  createGroupAction,
  createBulkGroupsAction,
  searchEligibleLeadersAction,
} from "../actions/group-actions";

export interface CandidateLeader {
  id: string;
  fullName: string;
  ansarId: string | null;
  phone: string | null;
  badgeNoOriginal: string | null;
}

interface CreateGroupDialogProps {
  eligibleLeaders: CandidateLeader[];
  totalEligibleCount?: number;
  canCreate: boolean;
  defaultOpen?: boolean;
}

export function CreateGroupDialog({
  eligibleLeaders,
  totalEligibleCount,
  canCreate,
  defaultOpen = false,
}: CreateGroupDialogProps) {
  const router = useRouter();
  const { t, locale } = useI18n();
  const isEn = locale === "en";
  const formatNum = useCallback(
    (n: number) => (isEn ? String(n) : enToBnDigits(n)),
    [isEn]
  );

  const bulkShiftKeyRef = useRef(false);
  const singleSearchInputRef = useRef<HTMLInputElement>(null);
  const bulkSearchInputRef = useRef<HTMLInputElement>(null);
  const singleListRef = useRef<HTMLDivElement>(null);

  const [open, setOpen] = useState(defaultOpen);
  const [activeTab, setActiveTab] = useState<"single" | "bulk">("single");

  // Single mode state
  const [search, setSearch] = useState("");
  const [singleSearchResults, setSingleSearchResults] = useState<CandidateLeader[]>([]);
  const [isSearchingSingle, setIsSearchingSingle] = useState(false);
  const [selectedLeaderRecord, setSelectedLeaderRecord] = useState<CandidateLeader | null>(null);
  const [highlightedIndex, setHighlightedIndex] = useState<number>(-1);

  // Bulk mode state
  const [bulkSearch, setBulkSearch] = useState("");
  const [bulkSearchResults, setBulkSearchResults] = useState<CandidateLeader[]>([]);
  const [isSearchingBulk, setIsSearchingBulk] = useState(false);
  const [selectedBulkMap, setSelectedBulkMap] = useState<Map<string, CandidateLeader>>(new Map());

  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  useEffect(() => {
    if (defaultOpen) {
      setOpen(true);
      router.replace("/groups", { scroll: false });
    }
  }, [defaultOpen, router]);

  useEffect(() => {
    const handleOpen = () => {
      if (canCreate) {
        setOpen(true);
      }
    };
    window.addEventListener("open-create-group-dialog", handleOpen);
    return () => {
      window.removeEventListener("open-create-group-dialog", handleOpen);
    };
  }, [canCreate]);

  // Focus active search input when tab switches while dialog is open
  useEffect(() => {
    if (!open) return;
    const frame = requestAnimationFrame(() => {
      if (activeTab === "single") {
        singleSearchInputRef.current?.focus();
      } else {
        bulkSearchInputRef.current?.focus();
      }
    });
    return () => cancelAnimationFrame(frame);
  }, [open, activeTab]);

  // Debounced search for single mode with stale-response protection
  useEffect(() => {
    const trimmed = search.trim();
    if (!trimmed) {
      setSingleSearchResults([]);
      setIsSearchingSingle(false);
      return;
    }

    let cancelled = false;
    setIsSearchingSingle(true);
    const timer = setTimeout(async () => {
      try {
        const result = await searchEligibleLeadersAction({
          query: trimmed,
          limit: 30,
        });
        if (!cancelled && result.success && result.data) {
          setSingleSearchResults(result.data);
        }
      } catch (err) {
        if (!cancelled) {
          console.error("Single leader search failed:", err);
        }
      } finally {
        if (!cancelled) {
          setIsSearchingSingle(false);
        }
      }
    }, 220);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [search]);

  // Debounced search for bulk mode with stale-response protection
  useEffect(() => {
    const trimmed = bulkSearch.trim();
    if (!trimmed) {
      setBulkSearchResults([]);
      setIsSearchingBulk(false);
      return;
    }

    let cancelled = false;
    setIsSearchingBulk(true);
    const timer = setTimeout(async () => {
      try {
        const result = await searchEligibleLeadersAction({
          query: trimmed,
          limit: 30,
        });
        if (!cancelled && result.success && result.data) {
          setBulkSearchResults(result.data);
        }
      } catch (err) {
        if (!cancelled) {
          console.error("Bulk leader search failed:", err);
        }
      } finally {
        if (!cancelled) {
          setIsSearchingBulk(false);
        }
      }
    }, 220);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [bulkSearch]);

  // Reset dialog state when closed
  const handleOpenChange = (nextOpen: boolean) => {
    setOpen(nextOpen);
    if (!nextOpen) {
      setSearch("");
      setBulkSearch("");
      setSingleSearchResults([]);
      setBulkSearchResults([]);
      setSelectedLeaderRecord(null);
      setHighlightedIndex(-1);
      setSelectedBulkMap(new Map());
      setError(null);
    }
  };

  const trimmedSingleSearch = search.trim();
  const trimmedBulkSearch = bulkSearch.trim();

  const filteredCandidates = useMemo(() => {
    if (!trimmedSingleSearch) return eligibleLeaders;
    return singleSearchResults;
  }, [eligibleLeaders, trimmedSingleSearch, singleSearchResults]);

  const filteredBulkCandidates = useMemo(() => {
    if (!trimmedBulkSearch) return eligibleLeaders;
    return bulkSearchResults;
  }, [eligibleLeaders, trimmedBulkSearch, bulkSearchResults]);

  // Reset keyboard highlight when list changes
  useEffect(() => {
    setHighlightedIndex(-1);
  }, [trimmedSingleSearch, singleSearchResults]);

  const selectedBulkList = useMemo(
    () => Array.from(selectedBulkMap.values()),
    [selectedBulkMap]
  );

  const selectedBulkIds = useMemo(
    () => Array.from(selectedBulkMap.keys()),
    [selectedBulkMap]
  );

  const visibleBulkIds = useMemo(
    () => filteredBulkCandidates.map((c) => c.id),
    [filteredBulkCandidates]
  );

  const bulkCandidateLookup = useMemo(() => {
    const map = new Map<string, CandidateLeader>(selectedBulkMap);
    for (const c of eligibleLeaders) map.set(c.id, c);
    for (const c of bulkSearchResults) map.set(c.id, c);
    return map;
  }, [selectedBulkMap, eligibleLeaders, bulkSearchResults]);

  const bulkSelection = useRangeSelection({
    visibleIds: visibleBulkIds,
    selectedIds: selectedBulkIds,
    onSelectionChange: (nextIds) => {
      const next = new Map<string, CandidateLeader>();
      for (const id of nextIds) {
        const candidate = bulkCandidateLookup.get(id);
        if (candidate) next.set(id, candidate);
      }
      setSelectedBulkMap(next);
    },
  });

  if (!canCreate) {
    return null;
  }

  const totalCount = totalEligibleCount ?? eligibleLeaders.length;
  const hasMoreSingleUnshown =
    !trimmedSingleSearch && eligibleLeaders.length < totalCount;
  const hasMoreBulkUnshown =
    !trimmedBulkSearch && eligibleLeaders.length < totalCount;

  // Single group submit
  const handleSingleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedLeaderRecord) {
      setError(
        isEn
          ? "Please select a group leader to continue."
          : "অনুগ্রহ করে একজন গ্রুপ লিডার নির্বাচন করুন।"
      );
      return;
    }

    setError(null);
    startTransition(async () => {
      const result = await createGroupAction({
        leaderPersonId: selectedLeaderRecord.id,
      });

      if (!result.success) {
        setError(result.error);
        return;
      }

      toast.success(
        isEn
          ? "New group created successfully"
          : "নতুন গ্রুপ সফলভাবে তৈরি হয়েছে"
      );
      handleOpenChange(false);

      if (result.data?.id) {
        router.push(`/groups/${result.data.id}`);
      } else {
        router.refresh();
      }
    });
  };

  // Bulk groups submit
  const handleBulkSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (selectedBulkIds.length === 0) {
      setError(
        isEn
          ? "Select at least one group leader to create groups."
          : "কমপক্ষে একজন গ্রুপ লিডার নির্বাচন করুন।"
      );
      return;
    }

    setError(null);
    startTransition(async () => {
      const result = await createBulkGroupsAction({
        leaderPersonIds: selectedBulkIds,
      });

      if (!result.success) {
        setError(result.error);
        return;
      }

      const count = result.data?.count ?? selectedBulkIds.length;
      toast.success(
        isEn
          ? `${formatNum(count)} ${count === 1 ? "group" : "groups"} created successfully`
          : `${formatNum(count)}টি নতুন গ্রুপ সফলভাবে তৈরি হয়েছে`
      );
      handleOpenChange(false);
      router.refresh();
    });
  };

  // Keyboard navigation in Single mode search input
  const handleSingleSearchKeyDown = (
    e: React.KeyboardEvent<HTMLInputElement>
  ) => {
    if (filteredCandidates.length === 0) return;

    if (e.key === "ArrowDown") {
      e.preventDefault();
      const next =
        highlightedIndex < filteredCandidates.length - 1
          ? highlightedIndex + 1
          : 0;
      setHighlightedIndex(next);
      const row = singleListRef.current?.querySelector<HTMLElement>(
        `[data-candidate-index="${next}"]`
      );
      row?.scrollIntoView({ block: "nearest" });
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      const prev =
        highlightedIndex > 0
          ? highlightedIndex - 1
          : filteredCandidates.length - 1;
      setHighlightedIndex(prev);
      const row = singleListRef.current?.querySelector<HTMLElement>(
        `[data-candidate-index="${prev}"]`
      );
      row?.scrollIntoView({ block: "nearest" });
    } else if (e.key === "Enter" && highlightedIndex >= 0) {
      e.preventDefault();
      const target = filteredCandidates[highlightedIndex];
      if (target) {
        setSelectedLeaderRecord(target);
        setError(null);
      }
    }
  };

  // Bulk selection toggles
  const handleToggleBulk = (candidate: CandidateLeader, index: number) => {
    bulkSelection.toggleRow(candidate.id, index, bulkShiftKeyRef.current);
    bulkShiftKeyRef.current = false;
  };

  const handleRemoveBulkChip = (id: string) => {
    setSelectedBulkMap((prev) => {
      const next = new Map(prev);
      next.delete(id);
      return next;
    });
  };

  const handleClearSingleSearch = () => {
    setSearch("");
    singleSearchInputRef.current?.focus();
  };

  const handleClearBulkSearch = () => {
    setBulkSearch("");
    bulkSearchInputRef.current?.focus();
  };

  // Live header counter based on active tab & search state
  const activeQuery =
    activeTab === "single" ? trimmedSingleSearch : trimmedBulkSearch;
  const activeSearching =
    activeTab === "single" ? isSearchingSingle : isSearchingBulk;
  const activeResultCount =
    activeTab === "single"
      ? filteredCandidates.length
      : filteredBulkCandidates.length;

  return (
    <>
      <Button
        onClick={() => handleOpenChange(true)}
        className="gap-2 shrink-0 motion-safe:active:scale-[0.96] transition-transform"
      >
        <AddIcon className="size-4" strokeWidth={2} aria-hidden="true" />
        <span>{t.groups.newGroup}</span>
      </Button>

      <Dialog open={open} onOpenChange={handleOpenChange}>
        <DialogContent className="sm:max-w-[560px] max-h-[88vh] p-0 gap-0 overflow-hidden flex flex-col">
          {/* Header */}
          <DialogHeader className="px-5 pt-5 pb-3 gap-1 shrink-0">
            <div className="flex items-start justify-between gap-3">
              <div className="space-y-0.5 min-w-0">
                <DialogTitle className="flex items-center gap-2 text-base font-semibold leading-snug text-foreground text-balance">
                  <UserAddIcon
                    className="size-4.5 shrink-0 text-primary"
                    strokeWidth={2}
                    aria-hidden="true"
                  />
                  <span className="truncate">{t.groupDetails.newGroupTitle}</span>
                </DialogTitle>
                <DialogDescription className="text-xs leading-relaxed text-muted-foreground text-pretty">
                  {t.groupDetails.newGroupDesc}
                </DialogDescription>
              </div>
              <span className="shrink-0 pt-0.5 text-xs font-medium text-muted-foreground tabular-nums">
                {activeQuery
                  ? activeSearching
                    ? t.command.searching
                    : isEn
                      ? `${formatNum(activeResultCount)} found`
                      : `${formatNum(activeResultCount)} জন পাওয়া গেছে`
                  : isEn
                    ? `${formatNum(totalCount)} eligible`
                    : `${formatNum(totalCount)} জন যোগ্য`}
              </span>
            </div>
          </DialogHeader>

          {/* Flush Mode Tabs */}
          <Tabs
            value={activeTab}
            onValueChange={(val) => {
              setActiveTab(val as "single" | "bulk");
              setError(null);
            }}
            className="flex-1 flex flex-col min-h-0 gap-0"
          >
            <TabsList
              variant="line"
              className="w-full justify-start px-5 gap-5 border-b border-border rounded-none bg-transparent h-9 shrink-0"
            >
              <TabsTrigger
                value="single"
                className="flex-none px-0.5 pb-2 pt-1 text-[13px] font-medium gap-1.5"
              >
                <UserIcon
                  className={cn(
                    "size-3.5 shrink-0 transition-colors",
                    activeTab === "single"
                      ? "text-primary"
                      : "text-muted-foreground"
                  )}
                  strokeWidth={activeTab === "single" ? 2 : 1.75}
                  aria-hidden="true"
                />
                <span>{t.groupDetails.singleGroupTab}</span>
              </TabsTrigger>
              <TabsTrigger
                value="bulk"
                className="flex-none px-0.5 pb-2 pt-1 text-[13px] font-medium gap-1.5"
              >
                <MembersIcon
                  className={cn(
                    "size-3.5 shrink-0 transition-colors",
                    activeTab === "bulk"
                      ? "text-primary"
                      : "text-muted-foreground"
                  )}
                  strokeWidth={activeTab === "bulk" ? 2 : 1.75}
                  aria-hidden="true"
                />
                <span>{t.groupDetails.bulkGroupTab}</span>
                {selectedBulkIds.length > 0 && (
                  <span className="ml-0.5 inline-flex items-center justify-center rounded-sm bg-primary/12 border border-primary/20 px-1.5 py-0 h-4.5 text-[11px] font-semibold tabular-nums text-primary">
                    {formatNum(selectedBulkIds.length)}
                  </span>
                )}
              </TabsTrigger>
            </TabsList>

            {error && (
              <div className="px-5 pt-3 shrink-0">
                <Alert variant="destructive" className="py-2.5">
                  <ErrorCircleIcon className="size-4" aria-hidden="true" />
                  <AlertDescription className="text-xs leading-relaxed">
                    {error}
                  </AlertDescription>
                </Alert>
              </div>
            )}

            {/* TAB 1: SINGLE GROUP CREATION */}
            <TabsContent
              value="single"
              className="flex-1 flex flex-col min-h-0 mt-0 focus-visible:outline-none"
            >
              <form
                onSubmit={handleSingleSubmit}
                className="flex-1 flex flex-col min-h-0"
              >
                {/* SearchIcon Bar */}
                <div className="px-5 pt-3.5 pb-3 shrink-0">
                  <div className="relative flex items-center">
                    <SearchIcon
                      className="pointer-events-none absolute left-3 size-4 text-muted-foreground"
                      aria-hidden="true"
                    />
                    <Input
                      ref={singleSearchInputRef}
                      id="leader-search"
                      placeholder={t.groupDetails.searchLeaderPlaceholder}
                      aria-label={t.groupDetails.searchLeader}
                      className="h-9 pl-9 pr-9 text-base sm:text-sm bg-background border-border"
                      value={search}
                      onChange={(e) => setSearch(e.target.value)}
                      onKeyDown={handleSingleSearchKeyDown}
                    />
                    {isSearchingSingle ? (
                      <SpinnerIcon
                        className="pointer-events-none absolute right-3 size-4 animate-spin text-muted-foreground"
                        aria-hidden="true"
                      />
                    ) : search.length > 0 ? (
                      <button
                        type="button"
                        onClick={handleClearSingleSearch}
                        className="absolute right-1.5 inline-flex size-6 items-center justify-center rounded-sm text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                        aria-label={t.common.clear}
                      >
                        <CloseIcon className="size-3.5" aria-hidden="true" />
                      </button>
                    ) : null}
                  </div>
                </div>

                {/* Compact Selected Leader Strip (keeps list visible — zero layout collapse) */}
                {selectedLeaderRecord && (
                  <div className="px-5 pb-3 shrink-0">
                    <div className="flex items-center justify-between gap-3 rounded-md border border-primary/30 bg-primary/[0.04] px-3 py-2">
                      <div className="min-w-0 flex-1 space-y-0.5">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-sm font-semibold text-foreground truncate leading-snug">
                            {selectedLeaderRecord.fullName}
                          </span>
                          <Badge
                            variant="outline"
                            className="gap-1.5 px-1.5 py-0 h-5 text-[11px] font-medium bg-[var(--badge-group-leader-bg)] text-[var(--badge-group-leader)] border-[var(--badge-group-leader-border)] shrink-0"
                          >
                            <span
                              className="size-1.5 rounded-full bg-[var(--badge-group-leader)] shrink-0"
                              aria-hidden="true"
                            />
                            <span>
                              {isEn
                                ? "Group Leader · Orange"
                                : "গ্রুপ লিডার · কমলা"}
                            </span>
                          </Badge>
                        </div>
                        <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-muted-foreground font-mono tabular-nums">
                          {selectedLeaderRecord.badgeNoOriginal && (
                            <span className="text-foreground/85 font-medium">
                              {selectedLeaderRecord.badgeNoOriginal}
                            </span>
                          )}
                          {selectedLeaderRecord.badgeNoOriginal &&
                            (selectedLeaderRecord.ansarId ||
                              selectedLeaderRecord.phone) && (
                              <span
                                className="text-border select-none"
                                aria-hidden="true"
                              >
                                ·
                              </span>
                            )}
                          {selectedLeaderRecord.ansarId && (
                            <span>
                              {t.common.id}: {selectedLeaderRecord.ansarId}
                            </span>
                          )}
                          {selectedLeaderRecord.ansarId &&
                            selectedLeaderRecord.phone && (
                              <span
                                className="text-border select-none"
                                aria-hidden="true"
                              >
                                ·
                              </span>
                            )}
                          {selectedLeaderRecord.phone && (
                            <span>
                              {formatBangladeshiPhone(
                                selectedLeaderRecord.phone
                              )}
                            </span>
                          )}
                          {!selectedLeaderRecord.badgeNoOriginal &&
                            !selectedLeaderRecord.ansarId &&
                            !selectedLeaderRecord.phone && <span>—</span>}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => setSelectedLeaderRecord(null)}
                        aria-label={t.groupDetails.chooseOtherLeader}
                        className="inline-flex size-7 shrink-0 items-center justify-center rounded-sm text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                      >
                        <CloseIcon className="size-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                )}

                {/* Fused Hairline Candidate List */}
                <div className="flex-1 flex flex-col min-h-0 border-t border-b border-border bg-background">
                  <div
                    ref={singleListRef}
                    role="listbox"
                    aria-label={
                      isEn
                        ? "Eligible group leaders"
                        : "যোগ্য গ্রুপ লিডার তালিকা"
                    }
                    className="flex-1 overflow-y-auto overscroll-contain [scrollbar-width:thin] divide-y divide-border/50 min-h-[210px] max-h-[320px]"
                  >
                    {isSearchingSingle ? (
                      <div className="flex items-center justify-center py-12 px-5 text-xs text-muted-foreground gap-2">
                        <SpinnerIcon
                          className="size-4 animate-spin text-primary"
                          aria-hidden="true"
                        />
                        <span>{t.command.searching}</span>
                      </div>
                    ) : filteredCandidates.length === 0 ? (
                      <div className="py-10 px-5 text-center flex flex-col items-center justify-center gap-2 min-h-[210px]">
                        <MembersIcon
                          className="size-5 text-muted-foreground/60"
                          aria-hidden="true"
                        />
                        <p className="text-sm font-medium text-foreground">
                          {trimmedSingleSearch
                            ? t.command.notFound
                            : isEn
                              ? "No eligible leaders available"
                              : "কোনো যোগ্য গ্রুপ লিডার নেই"}
                        </p>
                        <p className="text-xs text-muted-foreground leading-relaxed max-w-xs text-pretty">
                          {trimmedSingleSearch
                            ? `“${trimmedSingleSearch}” ${t.groupDetails.tryOtherSearchTerm}`
                            : t.groupDetails.allLeadersAssigned}
                        </p>
                        {trimmedSingleSearch ? (
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={handleClearSingleSearch}
                            className="mt-1 h-7 text-xs"
                          >
                            {isEn ? "Clear search" : "অনুসন্ধান মুছুন"}
                          </Button>
                        ) : (
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => {
                              handleOpenChange(false);
                              router.push("/groups");
                            }}
                            className="mt-1 h-7 text-xs"
                          >
                            {t.groupDetails.backToGroups}
                          </Button>
                        )}
                      </div>
                    ) : (
                      filteredCandidates.map((c, idx) => {
                        const isSelected = selectedLeaderRecord?.id === c.id;
                        const isHighlighted = highlightedIndex === idx;
                        return (
                          <button
                            key={c.id}
                            type="button"
                            role="option"
                            aria-selected={isSelected}
                            data-candidate-index={idx}
                            onClick={() => {
                              setSelectedLeaderRecord(c);
                              setHighlightedIndex(idx);
                              setError(null);
                            }}
                            className={cn(
                              "group relative w-full text-left px-5 py-2.5 flex items-center gap-3 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset",
                              isSelected
                                ? "bg-primary/[0.06] hover:bg-primary/[0.09] before:absolute before:inset-y-0 before:left-0 before:w-0.5 before:bg-primary"
                                : isHighlighted
                                  ? "bg-muted/70"
                                  : "bg-transparent hover:bg-muted/50 active:bg-muted/70"
                            )}
                          >
                            <div className="min-w-0 flex-1 space-y-0.5">
                              <div className="flex items-center justify-between gap-2">
                                <span
                                  title={c.fullName}
                                  className={cn(
                                    "text-sm leading-snug truncate",
                                    isSelected
                                      ? "font-semibold text-foreground"
                                      : "font-medium text-foreground"
                                  )}
                                >
                                  {c.fullName}
                                </span>
                                {c.badgeNoOriginal && (
                                  <Badge
                                    variant="outline"
                                    className="font-mono tabular-nums text-xs font-medium px-1.5 py-0 h-5 shrink-0 bg-[var(--badge-group-leader-bg)] text-[var(--badge-group-leader)] border-[var(--badge-group-leader-border)]"
                                  >
                                    {c.badgeNoOriginal}
                                  </Badge>
                                )}
                              </div>

                              <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-muted-foreground font-mono tabular-nums">
                                {c.ansarId && (
                                  <span className="truncate">
                                    {t.common.id}: {c.ansarId}
                                  </span>
                                )}
                                {c.ansarId && c.phone && (
                                  <span
                                    className="text-border select-none"
                                    aria-hidden="true"
                                  >
                                    ·
                                  </span>
                                )}
                                {c.phone && (
                                  <span>{formatBangladeshiPhone(c.phone)}</span>
                                )}
                                {!c.ansarId && !c.phone && <span>—</span>}
                              </div>
                            </div>

                            <div className="shrink-0">
                              {isSelected ? (
                                <span className="inline-flex size-5 items-center justify-center rounded-sm bg-primary/12 text-primary">
                                  <CheckIcon
                                    className="size-3.5"
                                    strokeWidth={2.5}
                                    aria-hidden="true"
                                  />
                                </span>
                              ) : (
                                <ChevronRightIcon
                                  className="size-4 text-muted-foreground/35 group-hover:text-foreground/70 group-hover:translate-x-0.5 transition-[color,transform] duration-150"
                                  aria-hidden="true"
                                />
                              )}
                            </div>
                          </button>
                        );
                      })
                    )}
                  </div>

                  {/* Honest truncation footer */}
                  {hasMoreSingleUnshown && !isSearchingSingle && (
                    <div className="px-5 py-2 bg-muted/25 border-t border-border/60 text-xs text-muted-foreground tabular-nums shrink-0">
                      {isEn
                        ? `Showing first ${formatNum(filteredCandidates.length)} of ${formatNum(totalCount)} — search to find others`
                        : `মোট ${formatNum(totalCount)} জনের মধ্যে প্রথম ${formatNum(filteredCandidates.length)} জন দেখানো হচ্ছে — বাকিদের খুঁজতে সার্চ করুন`}
                    </div>
                  )}
                </div>

                {/* Grounded Footer */}
                <DialogFooter className="flex flex-row items-center justify-between gap-3 px-5 py-3.5 bg-muted/20 shrink-0">
                  <span className="hidden sm:inline text-xs text-muted-foreground truncate">
                    {selectedLeaderRecord
                      ? isEn
                        ? `Selected: ${selectedLeaderRecord.fullName}`
                        : `নির্বাচিত: ${selectedLeaderRecord.fullName}`
                      : isEn
                        ? "Select a leader from the list"
                        : "তালিকা থেকে একজন লিডার নির্বাচন করুন"}
                  </span>

                  <div className="flex items-center justify-end gap-2.5 ml-auto">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => handleOpenChange(false)}
                      disabled={isPending}
                      className="motion-safe:active:scale-[0.96] transition-transform"
                    >
                      {t.groupDetails.cancel}
                    </Button>
                    <Button
                      type="submit"
                      size="sm"
                      disabled={!selectedLeaderRecord || isPending}
                      className="gap-1.5 motion-safe:active:scale-[0.96] transition-transform"
                    >
                      {isPending ? (
                        <>
                          <SpinnerIcon
                            className="size-3.5 animate-spin"
                            aria-hidden="true"
                          />
                          <span>{t.groupDetails.creatingGroup}</span>
                        </>
                      ) : (
                        <>
                          <span>{t.groupDetails.saveAndProceed}</span>
                          <ArrowRightIcon
                            className="size-3.5"
                            strokeWidth={2}
                            aria-hidden="true"
                          />
                        </>
                      )}
                    </Button>
                  </div>
                </DialogFooter>
              </form>
            </TabsContent>

            {/* TAB 2: BULK GROUP CREATION */}
            <TabsContent
              value="bulk"
              className="flex-1 flex flex-col min-h-0 mt-0 focus-visible:outline-none"
            >
              <form
                onSubmit={handleBulkSubmit}
                className="flex-1 flex flex-col min-h-0"
              >
                {/* SearchIcon Bar */}
                <div className="px-5 pt-3.5 pb-3 shrink-0">
                  <div className="relative flex items-center">
                    <SearchIcon
                      className="pointer-events-none absolute left-3 size-4 text-muted-foreground"
                      aria-hidden="true"
                    />
                    <Input
                      ref={bulkSearchInputRef}
                      id="bulk-leader-search"
                      placeholder={t.groupDetails.bulkFilterPlaceholder}
                      aria-label={t.groupDetails.filterCandidates}
                      className="h-9 pl-9 pr-9 text-base sm:text-sm bg-background border-border"
                      value={bulkSearch}
                      onChange={(e) => setBulkSearch(e.target.value)}
                    />
                    {isSearchingBulk ? (
                      <SpinnerIcon
                        className="pointer-events-none absolute right-3 size-4 animate-spin text-muted-foreground"
                        aria-hidden="true"
                      />
                    ) : bulkSearch.length > 0 ? (
                      <button
                        type="button"
                        onClick={handleClearBulkSearch}
                        className="absolute right-1.5 inline-flex size-6 items-center justify-center rounded-sm text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                        aria-label={t.common.clear}
                      >
                        <CloseIcon className="size-3.5" aria-hidden="true" />
                      </button>
                    ) : null}
                  </div>
                </div>

                {/* Selected Leaders Tray (persists across searches) */}
                {selectedBulkList.length > 0 && (
                  <div className="px-5 pb-3 shrink-0">
                    <div className="rounded-md border border-border/80 bg-muted/35 p-2">
                      <div className="flex items-center justify-between gap-2 pb-1.5 px-0.5 text-xs">
                        <span className="font-medium text-muted-foreground tabular-nums">
                          {isEn
                            ? `Selected (${formatNum(selectedBulkList.length)})`
                            : `নির্বাচিত (${formatNum(selectedBulkList.length)})`}
                        </span>
                        <button
                          type="button"
                          onClick={bulkSelection.clearAll}
                          className="text-xs font-medium text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-sm px-1"
                        >
                          {isEn ? "Clear all" : "সব মুছুন"}
                        </button>
                      </div>
                      <div className="flex flex-wrap gap-1.5 max-h-20 overflow-y-auto overscroll-contain [scrollbar-width:thin]">
                        {selectedBulkList.map((p) => (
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
                              onClick={() => handleRemoveBulkChip(p.id)}
                              className="ml-0.5 inline-flex size-4 items-center justify-center rounded-sm text-muted-foreground transition-colors hover:bg-muted hover:text-destructive focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                              aria-label={`${t.common.delete} ${p.fullName}`}
                            >
                              <CloseIcon className="size-3" aria-hidden="true" />
                            </button>
                          </Badge>
                        ))}
                      </div>
                    </div>
                  </div>
                )}

                {/* Fused Hairline List Frame */}
                <div className="flex-1 flex flex-col min-h-0 border-t border-b border-border bg-background">
                  {/* Bulk Master Toolbar — checkbox aligned at px-5 with row checkboxes below */}
                  <div className="flex items-center justify-between gap-2 px-5 py-2 bg-muted/40 border-b border-border/80 text-xs shrink-0">
                    <div className="flex items-center">
                      <SelectionHeaderMenu
                        visibleIds={visibleBulkIds}
                        totalSelectedCount={bulkSelection.selectedIds.length}
                        visibleSelectedCount={bulkSelection.visibleSelectedCount}
                        allVisibleSelected={bulkSelection.allVisibleSelected}
                        someVisibleSelected={bulkSelection.someVisibleSelected}
                        onToggleAllVisible={bulkSelection.toggleAllVisible}
                        onSelectAllVisible={bulkSelection.selectAllVisible}
                        onInvertVisible={bulkSelection.invertVisible}
                        onClearAll={bulkSelection.clearAll}
                        onApplyInterval={bulkSelection.applyInterval}
                        locale={isEn ? "en" : "bn"}
                        disabled={
                          isSearchingBulk || filteredBulkCandidates.length === 0
                        }
                        ariaLabel={
                          isEn
                            ? "Select all visible leaders"
                            : "তালিকার সবগুলো নির্বাচন করুন"
                        }
                      />
                      {/* ml-6 clears SelectionHeaderMenu's absolute-positioned chevron trigger */}
                      <button
                        type="button"
                        onClick={bulkSelection.toggleAllVisible}
                        disabled={
                          isSearchingBulk || filteredBulkCandidates.length === 0
                        }
                        className="ml-6 font-medium text-foreground transition-colors hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-sm disabled:pointer-events-none disabled:opacity-50"
                      >
                        {bulkSelection.allVisibleSelected &&
                        filteredBulkCandidates.length > 0
                          ? t.groupDetails.deselectAll
                          : t.groupDetails.selectAll}
                      </button>
                    </div>

                    {bulkSelection.selectedIds.length > 0 ? (
                      <span className="text-muted-foreground font-medium tabular-nums">
                        {isEn
                          ? `${formatNum(bulkSelection.selectedIds.length)} selected`
                          : `${formatNum(bulkSelection.selectedIds.length)} জন নির্বাচিত`}
                        {bulkSelection.hiddenSelectedCount > 0
                          ? isEn
                            ? ` (${formatNum(bulkSelection.visibleSelectedCount)} shown)`
                            : ` (${formatNum(bulkSelection.visibleSelectedCount)} দৃশ্যমান)`
                          : ""}
                      </span>
                    ) : filteredBulkCandidates.length > 1 ? (
                      <span className="hidden sm:inline text-muted-foreground/80">
                        {isEn
                          ? "Shift+click for range"
                          : "রেঞ্জের জন্য Shift+ক্লিক"}
                      </span>
                    ) : null}
                  </div>

                  {/* Bulk Candidate Checklist */}
                  <div
                    role="group"
                    aria-label={
                      isEn
                        ? "Bulk group leader checklist"
                        : "বাল্ক গ্রুপ লিডার চেকলিস্ট"
                    }
                    className="flex-1 overflow-y-auto overscroll-contain [scrollbar-width:thin] divide-y divide-border/50 min-h-[210px] max-h-[300px]"
                  >
                    {isSearchingBulk ? (
                      <div className="flex items-center justify-center py-12 px-5 text-xs text-muted-foreground gap-2">
                        <SpinnerIcon
                          className="size-4 animate-spin text-primary"
                          aria-hidden="true"
                        />
                        <span>{t.command.searching}</span>
                      </div>
                    ) : filteredBulkCandidates.length === 0 ? (
                      <div className="py-10 px-5 text-center flex flex-col items-center justify-center gap-2 min-h-[210px]">
                        <MembersIcon
                          className="size-5 text-muted-foreground/60"
                          aria-hidden="true"
                        />
                        <p className="text-sm font-medium text-foreground">
                          {trimmedBulkSearch
                            ? t.command.notFound
                            : isEn
                              ? "No eligible leaders available"
                              : "কোনো যোগ্য গ্রুপ লিডার নেই"}
                        </p>
                        <p className="text-xs text-muted-foreground leading-relaxed max-w-xs text-pretty">
                          {trimmedBulkSearch
                            ? `“${trimmedBulkSearch}” ${t.groupDetails.tryOtherSearchTerm}`
                            : t.groupDetails.noEligibleLeaders}
                        </p>
                        {trimmedBulkSearch ? (
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={handleClearBulkSearch}
                            className="mt-1 h-7 text-xs"
                          >
                            {isEn ? "Clear search" : "অনুসন্ধান মুছুন"}
                          </Button>
                        ) : (
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => {
                              handleOpenChange(false);
                              router.push("/groups");
                            }}
                            className="mt-1 h-7 text-xs"
                          >
                            {t.groupDetails.backToGroups}
                          </Button>
                        )}
                      </div>
                    ) : (
                      filteredBulkCandidates.map((c, idx) => {
                        const isChecked = bulkSelection.selectedSet.has(c.id);
                        return (
                          <label
                            key={c.id}
                            onPointerDown={(e) => {
                              bulkShiftKeyRef.current = e.shiftKey;
                            }}
                            onKeyDown={(e) => {
                              bulkShiftKeyRef.current = e.shiftKey;
                            }}
                            className={cn(
                              "relative px-5 py-2.5 flex items-center gap-3.5 cursor-pointer select-none transition-colors",
                              isChecked
                                ? "bg-primary/[0.06] hover:bg-primary/[0.09] before:absolute before:inset-y-0 before:left-0 before:w-0.5 before:bg-primary"
                                : "bg-transparent hover:bg-muted/50"
                            )}
                          >
                            <Checkbox
                              checked={isChecked}
                              onCheckedChange={() => handleToggleBulk(c, idx)}
                              aria-label={`${t.common.select} ${c.fullName}`}
                              className="shrink-0"
                            />

                            <div className="min-w-0 flex-1 space-y-0.5">
                              <div className="flex items-center justify-between gap-2">
                                <span
                                  title={c.fullName}
                                  className={cn(
                                    "text-sm leading-snug truncate",
                                    isChecked
                                      ? "font-semibold text-foreground"
                                      : "font-medium text-foreground"
                                  )}
                                >
                                  {c.fullName}
                                </span>
                                {c.badgeNoOriginal && (
                                  <Badge
                                    variant="outline"
                                    className="font-mono tabular-nums text-xs font-medium px-1.5 py-0 h-5 shrink-0 bg-[var(--badge-group-leader-bg)] text-[var(--badge-group-leader)] border-[var(--badge-group-leader-border)]"
                                  >
                                    {c.badgeNoOriginal}
                                  </Badge>
                                )}
                              </div>

                              <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-muted-foreground font-mono tabular-nums">
                                {c.ansarId && (
                                  <span className="truncate">
                                    {t.common.id}: {c.ansarId}
                                  </span>
                                )}
                                {c.ansarId && c.phone && (
                                  <span
                                    className="text-border select-none"
                                    aria-hidden="true"
                                  >
                                    ·
                                  </span>
                                )}
                                {c.phone && (
                                  <span>{formatBangladeshiPhone(c.phone)}</span>
                                )}
                                {!c.ansarId && !c.phone && <span>—</span>}
                              </div>
                            </div>
                          </label>
                        );
                      })
                    )}
                  </div>

                  {/* Honest truncation footer */}
                  {hasMoreBulkUnshown && !isSearchingBulk && (
                    <div className="px-5 py-2 bg-muted/25 border-t border-border/60 text-xs text-muted-foreground tabular-nums shrink-0">
                      {isEn
                        ? `Showing first ${formatNum(filteredBulkCandidates.length)} of ${formatNum(totalCount)} — search to find others`
                        : `মোট ${formatNum(totalCount)} জনের মধ্যে প্রথম ${formatNum(filteredBulkCandidates.length)} জন দেখানো হচ্ছে — বাকিদের খুঁজতে সার্চ করুন`}
                    </div>
                  )}
                </div>

                {/* Grounded Footer */}
                <DialogFooter className="flex flex-row items-center justify-between gap-3 px-5 py-3.5 bg-muted/20 shrink-0">
                  <span className="hidden sm:inline text-xs text-muted-foreground tabular-nums truncate">
                    {selectedBulkIds.length > 0
                      ? isEn
                        ? `${formatNum(selectedBulkIds.length)} ${selectedBulkIds.length === 1 ? "group" : "groups"} ready to form`
                        : `${formatNum(selectedBulkIds.length)}টি গ্রুপ তৈরির জন্য প্রস্তুত`
                      : isEn
                        ? "Select one or more leaders"
                        : "এক বা একাধিক লিডার নির্বাচন করুন"}
                  </span>

                  <div className="flex items-center justify-end gap-2.5 ml-auto">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => handleOpenChange(false)}
                      disabled={isPending}
                      className="motion-safe:active:scale-[0.96] transition-transform"
                    >
                      {t.groupDetails.cancel}
                    </Button>
                    <Button
                      type="submit"
                      size="sm"
                      disabled={selectedBulkIds.length === 0 || isPending}
                      className="gap-1.5 motion-safe:active:scale-[0.96] transition-transform"
                    >
                      {isPending ? (
                        <>
                          <SpinnerIcon
                            className="size-3.5 animate-spin"
                            aria-hidden="true"
                          />
                          <span>{t.groupDetails.creatingGroup}</span>
                        </>
                      ) : (
                        <>
                          <MembersIcon
                            className="size-3.5"
                            strokeWidth={2}
                            aria-hidden="true"
                          />
                          <span className="tabular-nums">
                            {selectedBulkIds.length > 0
                              ? isEn
                                ? `Create ${formatNum(selectedBulkIds.length)} ${selectedBulkIds.length === 1 ? "Group" : "Groups"}`
                                : `${formatNum(selectedBulkIds.length)} ${t.groupDetails.createGroupsCount}`
                              : t.groups.newGroup}
                          </span>
                        </>
                      )}
                    </Button>
                  </div>
                </DialogFooter>
              </form>
            </TabsContent>
          </Tabs>
        </DialogContent>
      </Dialog>
    </>
  );
}
