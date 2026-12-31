"use client";

import { useState, useEffect, useTransition, useMemo, useRef } from "react";
import { useRouter } from "next/navigation";
import {
  Plus,
  Search,
  Check,
  AlertCircle,
  X,
  Users,
  User,
  ArrowRight,
  ChevronRight,
  Loader2,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Alert, AlertDescription } from "@/components/ui/alert";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { useRangeSelection } from "@/hooks/use-range-selection";
import { SelectionHeaderMenu } from "@/components/shared/selection-header-menu";
import { enToBnDigits } from "@/domain/reports/badge-type-mapper";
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
  const bulkShiftKeyRef = useRef(false);
  const [open, setOpen] = useState(defaultOpen);
  const [activeTab, setActiveTab] = useState<"single" | "bulk">("single");

  // Single mode state
  const [search, setSearch] = useState("");
  const [singleSearchResults, setSingleSearchResults] = useState<CandidateLeader[]>([]);
  const [isSearchingSingle, setIsSearchingSingle] = useState(false);
  const [selectedLeaderRecord, setSelectedLeaderRecord] = useState<CandidateLeader | null>(null);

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

  // Debounced search for single mode
  useEffect(() => {
    const trimmed = search.trim();
    if (!trimmed) {
      setSingleSearchResults([]);
      setIsSearchingSingle(false);
      return;
    }

    setIsSearchingSingle(true);
    const timer = setTimeout(async () => {
      try {
        const result = await searchEligibleLeadersAction({
          query: trimmed,
          limit: 30,
        });
        if (result.success && result.data) {
          setSingleSearchResults(result.data);
        }
      } catch (err) {
        console.error("Single leader search failed:", err);
      } finally {
        setIsSearchingSingle(false);
      }
    }, 250);

    return () => clearTimeout(timer);
  }, [search]);

  // Debounced search for bulk mode
  useEffect(() => {
    const trimmed = bulkSearch.trim();
    if (!trimmed) {
      setBulkSearchResults([]);
      setIsSearchingBulk(false);
      return;
    }

    setIsSearchingBulk(true);
    const timer = setTimeout(async () => {
      try {
        const result = await searchEligibleLeadersAction({
          query: trimmed,
          limit: 30,
        });
        if (result.success && result.data) {
          setBulkSearchResults(result.data);
        }
      } catch (err) {
        console.error("Bulk leader search failed:", err);
      } finally {
        setIsSearchingBulk(false);
      }
    }, 250);

    return () => clearTimeout(timer);
  }, [bulkSearch]);

  // Reset dialog state when opened or closed
  const handleOpenChange = (nextOpen: boolean) => {
    setOpen(nextOpen);
    if (!nextOpen) {
      setSearch("");
      setBulkSearch("");
      setSingleSearchResults([]);
      setBulkSearchResults([]);
      setSelectedLeaderRecord(null);
      setSelectedBulkMap(new Map());
      setError(null);
    }
  };

  const filteredCandidates = useMemo(() => {
    if (!search.trim()) return eligibleLeaders;
    return singleSearchResults;
  }, [eligibleLeaders, search, singleSearchResults]);

  const filteredBulkCandidates = useMemo(() => {
    if (!bulkSearch.trim()) return eligibleLeaders;
    return bulkSearchResults;
  }, [eligibleLeaders, bulkSearch, bulkSearchResults]);

  const selectedBulkIds = useMemo(
    () => Array.from(selectedBulkMap.keys()),
    [selectedBulkMap]
  );

  if (!canCreate) {
    return null;
  }

  // Single group submit
  const handleSingleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedLeaderRecord) {
      setError("অনুগ্রহ করে একজন গ্রুপ লিডার নির্বাচন করুন।");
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

      toast.success("নতুন গ্রুপ সফলভাবে তৈরি হয়েছে");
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
      setError("কমপক্ষে একজন গ্রুপ লিডার নির্বাচন করুন।");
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
        `${enToBnDigits(count)}টি নতুন গ্রুপ সফলভাবে তৈরি হয়েছে`
      );
      handleOpenChange(false);
      router.refresh();
    });
  };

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

  // Bulk selection toggles
  const handleToggleBulk = (candidate: CandidateLeader, index: number) => {
    bulkSelection.toggleRow(candidate.id, index, bulkShiftKeyRef.current);
    bulkShiftKeyRef.current = false;
  };

  const totalCount = totalEligibleCount ?? eligibleLeaders.length;

  return (
    <>
      <Button
        onClick={() => handleOpenChange(true)}
        className="gap-2 shrink-0"
      >
        <Plus className="h-4 w-4" />
        <span>{t.groups.newGroup}</span>
      </Button>

      <Dialog open={open} onOpenChange={handleOpenChange}>
        <DialogContent className="max-w-xl max-h-[90vh] flex flex-col p-6 gap-5">
          <DialogHeader className="gap-1.5 pb-2 border-b border-border">
            <DialogTitle className="text-lg font-semibold text-foreground leading-snug">
              {t.groupDetails.newGroupTitle}
            </DialogTitle>
            <DialogDescription className="text-xs text-muted-foreground leading-relaxed">
              {t.groupDetails.newGroupDesc}
            </DialogDescription>
          </DialogHeader>

          {error && (
            <Alert variant="destructive">
              <AlertCircle className="h-4 w-4" />
              <AlertDescription className="text-xs leading-normal">
                {error}
              </AlertDescription>
            </Alert>
          )}

          <Tabs
            value={activeTab}
            onValueChange={(val) => {
              setActiveTab(val as "single" | "bulk");
              setError(null);
            }}
            className="flex-1 flex flex-col min-h-0"
          >
            <TabsList className="grid grid-cols-2 w-full p-1.5 pb-2 bg-muted/70 border border-border/70 rounded-lg mb-3 gap-1 h-auto group-data-horizontal/tabs:h-auto items-center">
              <TabsTrigger
                value="single"
                className={cn(
                  "h-8 w-full min-w-0 gap-1.5 sm:gap-2 text-xs sm:text-sm font-medium px-2.5 sm:px-3 rounded-md transition-[color,background-color,border-color] duration-150 normal-case tracking-normal inline-flex items-center justify-center",
                  activeTab === "single"
                    ? "bg-card text-foreground font-semibold border border-border"
                    : "text-muted-foreground/80 hover:text-foreground hover:bg-card/40 border border-transparent"
                )}
              >
                <User
                  className={cn(
                    "h-4 w-4 shrink-0 transition-colors",
                    activeTab === "single" ? "text-primary" : "text-muted-foreground"
                  )}
                />
                <span className="truncate">{t.groupDetails.singleGroupTab}</span>
              </TabsTrigger>
              <TabsTrigger
                value="bulk"
                className={cn(
                  "h-8 w-full min-w-0 gap-1.5 sm:gap-2 text-xs sm:text-sm font-medium px-2.5 sm:px-3 rounded-md transition-[color,background-color,border-color] duration-150 normal-case tracking-normal inline-flex items-center justify-center",
                  activeTab === "bulk"
                    ? "bg-card text-foreground font-semibold border border-border"
                    : "text-muted-foreground/80 hover:text-foreground hover:bg-card/40 border border-transparent"
                )}
              >
                <Users
                  className={cn(
                    "h-4 w-4 shrink-0 transition-colors",
                    activeTab === "bulk" ? "text-primary" : "text-muted-foreground"
                  )}
                />
                <span className="truncate">{t.groupDetails.bulkGroupTab}</span>
                {selectedBulkIds.length > 0 && (
                  <span
                    className={cn(
                      "ml-1 px-1.5 py-0.5 rounded-full text-xs tabular-nums font-semibold shrink-0 transition-colors",
                      activeTab === "bulk"
                        ? "bg-primary text-primary-foreground"
                        : "bg-muted-foreground/20 text-foreground"
                    )}
                  >
                    {enToBnDigits(selectedBulkIds.length)}
                  </span>
                )}
              </TabsTrigger>
            </TabsList>

            {/* TAB 1: SINGLE GROUP CREATION */}
            <TabsContent
              value="single"
              className="flex-1 flex flex-col min-h-0 gap-4 mt-0 focus-visible:outline-none"
            >
              <form
                onSubmit={handleSingleSubmit}
                className="flex-1 flex flex-col min-h-0 gap-4"
              >
                {selectedLeaderRecord ? (
                  /* Focused Confirmation Card */
                  <div className="border border-border bg-card rounded-md p-4 space-y-3">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <div className="text-xs text-muted-foreground font-medium mb-1">
                          {t.groupDetails.selectedLeader}
                        </div>
                        <div className="text-base font-semibold text-foreground leading-relaxed">
                          {selectedLeaderRecord.fullName}
                        </div>
                      </div>
                      <Badge className="bg-[var(--badge-group-leader-bg)] text-[var(--badge-group-leader)] border-[var(--badge-group-leader-border)] text-xs font-medium px-2.5 py-0.5 shadow-none shrink-0">
                        কমলা (গ্রুপ লিডার)
                      </Badge>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-2 border-t border-border/60 text-xs text-muted-foreground">
                      <div>
                        {t.groupDetails.badge}:{" "}
                        <span className="font-mono tabular-nums text-foreground font-medium">
                          {selectedLeaderRecord.badgeNoOriginal || "—"}
                        </span>
                      </div>
                      <div>
                        {t.common.id}:{" "}
                        <span className="font-mono tabular-nums text-foreground font-medium">
                          {selectedLeaderRecord.ansarId || "—"}
                        </span>
                      </div>
                      <div>
                        {t.dossier.phone}:{" "}
                        <span className="font-mono tabular-nums text-foreground font-medium">
                          {selectedLeaderRecord.phone || "—"}
                        </span>
                      </div>
                    </div>

                    <div className="pt-2 flex justify-end">
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => setSelectedLeaderRecord(null)}
                        className="text-xs text-muted-foreground hover:text-foreground h-8 px-2.5"
                      >
                        {t.groupDetails.chooseOtherLeader}
                      </Button>
                    </div>
                  </div>
                ) : (
                  /* Search & Select Leader */
                  <div className="flex-1 flex flex-col min-h-0 gap-2">
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between">
                        <Label
                          htmlFor="leader-search"
                          className="text-xs font-medium text-foreground"
                        >
                          {t.groupDetails.searchLeader}
                        </Label>
                        <span className="text-xs text-muted-foreground tabular-nums">
                          {t.groupDetails.totalEligible} {enToBnDigits(totalCount)} {t.common.personCount}
                        </span>
                      </div>
                      <div className="relative">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground pointer-events-none" />
                        <Input
                          id="leader-search"
                          autoFocus
                          placeholder={t.groupDetails.searchLeaderPlaceholder}
                          className="pl-9 pr-9 text-base sm:text-sm h-9"
                          value={search}
                          onChange={(e) => setSearch(e.target.value)}
                        />
                        {isSearchingSingle ? (
                          <Loader2 className="absolute right-2.5 top-1/2 -translate-y-1/2 h-4 w-4 animate-spin text-muted-foreground pointer-events-none" />
                        ) : search.trim().length > 0 ? (
                          <button
                            type="button"
                            onClick={() => setSearch("")}
                            className="absolute right-2 top-1/2 -translate-y-1/2 h-7 w-7 flex items-center justify-center rounded-full text-muted-foreground hover:text-foreground hover:bg-muted/60 transition-colors focus-visible:outline-ring"
                            aria-label={t.common.clear}
                          >
                            <X className="h-4 w-4" />
                          </button>
                        ) : null}
                      </div>
                    </div>

                    <div
                      role="listbox"
                      aria-label="যোগ্য গ্রুপ লিডার তালিকা"
                      className="flex-1 overflow-y-auto border border-border rounded-md divide-y divide-border/50 min-h-[200px] max-h-[340px] sm:max-h-[380px]"
                    >
                      {filteredCandidates.length === 0 ? (
                        <div className="p-6 text-center text-xs text-muted-foreground leading-relaxed flex flex-col items-center justify-center gap-3 min-h-[200px]">
                          {search.trim().length > 0 ? (
                            <span>
                              &ldquo;{search}&rdquo; {t.groupDetails.tryOtherSearchTerm}
                            </span>
                          ) : (
                            <>
                              <span>{t.groupDetails.allLeadersAssigned}</span>
                              <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                onClick={() => {
                                  handleOpenChange(false);
                                  router.push("/groups");
                                }}
                                className="text-xs h-8"
                              >
                                {t.groupDetails.backToGroups}
                              </Button>
                            </>
                          )}
                        </div>
                      ) : (
                        filteredCandidates.map((c) => (
                          <button
                            key={c.id}
                            type="button"
                            role="option"
                            aria-selected={false}
                            onClick={() => setSelectedLeaderRecord(c)}
                            className="group w-full text-left px-3 py-2.5 flex items-center gap-3 hover:bg-muted/50 active:bg-muted/70 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset focus-visible:outline-none transition-colors"
                          >
                            {/* Anchored Badge Slot */}
                            <div className="shrink-0 w-16 text-center">
                              {c.badgeNoOriginal ? (
                                <span className="inline-block w-full px-1.5 py-0.5 rounded-sm border border-[var(--badge-group-leader-border)] bg-[var(--badge-group-leader-bg)] text-[var(--badge-group-leader)] text-xs font-mono tabular-nums font-medium">
                                  {c.badgeNoOriginal}
                                </span>
                              ) : (
                                <span className="text-xs text-muted-foreground/50 font-mono">—</span>
                              )}
                            </div>

                            {/* Candidate Name & Structured Metadata */}
                            <div className="min-w-0 flex-1">
                              <div className="font-medium text-sm text-foreground truncate leading-relaxed">
                                {c.fullName}
                              </div>
                              <div className="text-xs text-muted-foreground flex items-center gap-2 mt-0.5">
                                {c.ansarId && (
                                  <span className="flex items-center gap-1">
                                    <span>{t.common.id}:</span>
                                    <span className="font-mono tabular-nums text-foreground/80 font-normal">
                                      {c.ansarId}
                                    </span>
                                  </span>
                                )}
                                {c.ansarId && c.phone && (
                                  <span className="text-muted-foreground/40">•</span>
                                )}
                                {c.phone && (
                                  <span className="font-mono tabular-nums text-muted-foreground/80">
                                    {c.phone}
                                  </span>
                                )}
                              </div>
                            </div>

                            {/* Subtle Interactive Cue */}
                            <div className="shrink-0 text-muted-foreground/40 group-hover:text-foreground group-hover:translate-x-0.5 transition-[color,transform] duration-150">
                              <ChevronRight className="h-4 w-4" />
                            </div>
                          </button>
                        ))
                      )}
                    </div>
                  </div>
                )}

                <DialogFooter className="pt-2 flex items-center justify-end gap-2.5 sm:justify-end">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => handleOpenChange(false)}
                    disabled={isPending}
                    className="text-xs h-9"
                  >
                    {t.groupDetails.cancel}
                  </Button>
                  <Button
                    type="submit"
                    disabled={!selectedLeaderRecord || isPending}
                    className="gap-2 text-xs h-9"
                  >
                    {isPending ? (
                      t.groupDetails.creatingGroup
                    ) : (
                      <>
                        <span>{t.groupDetails.saveAndProceed}</span>
                        <ArrowRight className="h-3.5 w-3.5" />
                      </>
                    )}
                  </Button>
                </DialogFooter>
              </form>
            </TabsContent>

            {/* TAB 2: BULK GROUP CREATION */}
            <TabsContent
              value="bulk"
              className="flex-1 flex flex-col min-h-0 gap-4 mt-0 focus-visible:outline-none"
            >
              <form
                onSubmit={handleBulkSubmit}
                className="flex-1 flex flex-col min-h-0 gap-4"
              >
                <div className="flex-1 flex flex-col min-h-0 gap-2">
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between">
                      <Label
                        htmlFor="bulk-leader-search"
                        className="text-xs font-medium text-foreground"
                      >
                        {t.groupDetails.filterCandidates}
                      </Label>
                      <span className="text-[11px] text-muted-foreground tabular-nums">
                        {t.groupDetails.selected}: {enToBnDigits(selectedBulkIds.length)} /{" "}
                        {enToBnDigits(totalCount)} {t.common.personCount}
                      </span>
                    </div>
                    <div className="relative">
                      <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground pointer-events-none" />
                      <Input
                        id="bulk-leader-search"
                        placeholder={t.groupDetails.bulkFilterPlaceholder}
                        className="pl-9 pr-9 text-base sm:text-sm h-9"
                        value={bulkSearch}
                        onChange={(e) => setBulkSearch(e.target.value)}
                      />
                      {isSearchingBulk ? (
                        <Loader2 className="absolute right-2.5 top-1/2 -translate-y-1/2 h-4 w-4 animate-spin text-muted-foreground pointer-events-none" />
                      ) : bulkSearch.trim().length > 0 ? (
                        <button
                          type="button"
                          onClick={() => setBulkSearch("")}
                          className="absolute right-2 top-1/2 -translate-y-1/2 h-7 w-7 flex items-center justify-center rounded-full text-muted-foreground hover:text-foreground hover:bg-muted/60 transition-colors focus-visible:outline-ring"
                          aria-label={t.common.clear}
                        >
                          <X className="h-4 w-4" />
                        </button>
                      ) : null}
                    </div>
                  </div>

                  {/* Bulk Master Toolbar */}
                  <div className="flex items-center justify-between px-3 py-2 bg-muted/40 border border-border rounded-t-md text-xs">
                    <div className="flex items-center gap-2 font-medium text-foreground select-none">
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
                        locale={locale === "en" ? "en" : "bn"}
                        disabled={filteredBulkCandidates.length === 0}
                        ariaLabel="তালিকার সবগুলো নির্বাচন করুন"
                      />
                      <span>
                        {t.groupDetails.selectAll}
                        {bulkSearch.trim().length > 0 && filteredBulkCandidates.length > 0
                          ? ` (${enToBnDigits(filteredBulkCandidates.length)})`
                          : ""}
                      </span>
                    </div>
                    {bulkSelection.selectedIds.length > 0 && (
                      <div className="flex items-center gap-2">
                        {bulkSelection.hiddenSelectedCount > 0 && (
                          <span className="text-muted-foreground tabular-nums">
                            {enToBnDigits(bulkSelection.visibleSelectedCount)}/{enToBnDigits(bulkSelection.selectedIds.length)}
                          </span>
                        )}
                        <button
                          type="button"
                          onClick={bulkSelection.clearAll}
                          className="text-xs text-muted-foreground hover:text-foreground underline decoration-dotted"
                        >
                          {t.groupDetails.deselectAll}
                        </button>
                      </div>
                    )}
                  </div>

                  {/* Bulk Candidate Checklist */}
                  <div
                    role="group"
                    aria-label="বাল্ক গ্রুপ লিডার চেকলিস্ট"
                    className="flex-1 overflow-y-auto border border-t-0 border-border rounded-b-md divide-y divide-border/50 min-h-[200px] max-h-[340px] sm:max-h-[380px]"
                  >
                    {filteredBulkCandidates.length === 0 ? (
                      <div className="p-6 text-center text-xs text-muted-foreground leading-relaxed flex flex-col items-center justify-center gap-3 min-h-[200px]">
                        {bulkSearch.trim().length > 0 ? (
                          <span>
                            &ldquo;{bulkSearch}&rdquo; {t.groupDetails.tryOtherSearchTerm}
                          </span>
                        ) : (
                          <>
                            <span>{t.groupDetails.noEligibleLeaders}</span>
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              onClick={() => {
                                handleOpenChange(false);
                                router.push("/groups");
                              }}
                              className="text-xs h-8"
                            >
                              {t.groupDetails.backToGroups}
                            </Button>
                          </>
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
                            className={`px-3 py-2.5 flex items-center gap-3 cursor-pointer select-none transition-colors border-b border-border/50 last:border-b-0 ${
                              isChecked
                                ? "bg-primary/5 hover:bg-primary/10"
                                : "hover:bg-muted/40"
                            }`}
                          >
                            <Checkbox
                              checked={isChecked}
                              onCheckedChange={() => handleToggleBulk(c, idx)}
                              aria-label={`${t.common.select} ${c.fullName}`}
                              className="shrink-0"
                            />

                            {/* Anchored Badge Slot */}
                            <div className="shrink-0 w-16 text-center">
                              {c.badgeNoOriginal ? (
                                <span className="inline-block w-full px-1.5 py-0.5 rounded-sm border border-[var(--badge-group-leader-border)] bg-[var(--badge-group-leader-bg)] text-[var(--badge-group-leader)] text-xs font-mono tabular-nums font-medium">
                                  {c.badgeNoOriginal}
                                </span>
                              ) : (
                                <span className="text-xs text-muted-foreground/50 font-mono">—</span>
                              )}
                            </div>

                            {/* Candidate Details */}
                            <div className="min-w-0 flex-1">
                              <div className="font-medium text-sm text-foreground truncate leading-relaxed">
                                {c.fullName}
                              </div>
                              <div className="text-xs text-muted-foreground flex items-center gap-2 mt-0.5">
                                {c.ansarId && (
                                  <span className="flex items-center gap-1">
                                    <span>{t.common.id}:</span>
                                    <span className="font-mono tabular-nums text-foreground/80 font-normal">
                                      {c.ansarId}
                                    </span>
                                  </span>
                                )}
                                {c.ansarId && c.phone && (
                                  <span className="text-muted-foreground/40">•</span>
                                )}
                                {c.phone && (
                                  <span className="font-mono tabular-nums text-muted-foreground/80">
                                    {c.phone}
                                  </span>
                                )}
                              </div>
                            </div>
                          </label>
                        );
                      })
                    )}
                  </div>
                </div>

                <DialogFooter className="pt-2 flex items-center justify-end gap-2.5 sm:justify-end">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => handleOpenChange(false)}
                    disabled={isPending}
                    className="text-xs h-9"
                  >
                    {t.groupDetails.cancel}
                  </Button>
                  <Button
                    type="submit"
                    disabled={selectedBulkIds.length === 0 || isPending}
                    className="gap-2 text-xs h-9"
                  >
                    {isPending ? (
                      t.groupDetails.creatingGroup
                    ) : (
                      <>
                        <Users className="h-3.5 w-3.5" />
                        <span>
                          {selectedBulkIds.length > 0
                            ? `${enToBnDigits(selectedBulkIds.length)} ${t.groupDetails.createGroupsCount}`
                            : t.groups.newGroup}
                        </span>
                      </>
                    )}
                  </Button>
                </DialogFooter>
              </form>
            </TabsContent>
          </Tabs>
        </DialogContent>
      </Dialog>
    </>
  );
}
