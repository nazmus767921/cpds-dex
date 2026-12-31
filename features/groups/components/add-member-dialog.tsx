"use client";

import { useState, useEffect, useMemo, useRef, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Search, X, Loader2, UserPlus } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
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

interface AddMemberDialogProps {
  groupId: string;
  eligibleCandidates: CandidateLeader[];
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function AddMemberDialog({
  groupId,
  eligibleCandidates,
  open,
  onOpenChange,
}: AddMemberDialogProps) {
  const router = useRouter();
  const { t, locale } = useI18n();
  const [selectedPersons, setSelectedPersons] = useState<CandidateLeader[]>([]);
  const [isPending, startTransition] = useTransition();
  const shiftKeyRef = useRef(false);

  const [query, setQuery] = useState("");
  const [searchResults, setSearchResults] = useState<CandidateLeader[]>([]);
  const [isSearching, setIsSearching] = useState(false);

  const candidates = useMemo(
    () => (query.trim() ? searchResults : eligibleCandidates.slice(0, 15)),
    [query, searchResults, eligibleCandidates]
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

  // Debounced server search
  useEffect(() => {
    const trimmed = query.trim();
    if (!trimmed) {
      setSearchResults([]);
      setIsSearching(false);
      return;
    }

    setIsSearching(true);
    const timer = setTimeout(async () => {
      try {
        const results = await searchEligibleMembersAction({
          groupId,
          query: trimmed,
          limit: 15,
        });
        if (results.success && results.data) {
          setSearchResults(results.data);
        }
      } catch (err) {
        console.error("Search failed:", err);
        toast.error("আনসার অনুসন্ধান ব্যর্থ হয়েছে। অনুগ্রহ করে আবার চেষ্টা করুন।");
      } finally {
        setIsSearching(false);
      }
    }, 250);

    return () => clearTimeout(timer);
  }, [query]);

  const toggleCandidate = (candidate: CandidateLeader) => {
    setSelectedPersons((prev) => {
      const exists = prev.some((p) => p.id === candidate.id);
      if (exists) {
        return prev.filter((p) => p.id !== candidate.id);
      } else {
        return [...prev, candidate];
      }
    });
  };

  const removeCandidate = (personId: string) => {
    setSelectedPersons((prev) => prev.filter((p) => p.id !== personId));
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
        const msg =
          count === 1
            ? `${personsToAdd[0].fullName} গ্রুপে যুক্ত হয়েছেন`
            : `${enToBnDigits(count)} জন আনসার গ্রুপে যুক্ত হয়েছেন`;

        toast.success(msg, {
          action: {
            label: "পূর্বাবস্থা",
            onClick: async () => {
              for (const mId of addedMembershipIds) {
                await removeMemberFromGroupAction({
                  groupId,
                  membershipId: mId,
                });
              }
              toast.success("আনসার সংযোজন পূর্বাবস্থায় ফিরিয়ে আনা হয়েছে");
              router.refresh();
            },
          },
        });

        setSelectedPersons([]);
        setQuery("");
        onOpenChange(false);
        router.refresh();
      } else {
        toast.error(
          (result as { error?: string }).error || "আনসার যোগ করতে ব্যর্থ হয়েছে"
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

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-base font-bold">
            <UserPlus className="h-5 w-5 text-primary" />
            <span>{t.groupDetails.addAnsar}</span>
          </DialogTitle>
          <DialogDescription className="text-xs text-muted-foreground">
            {t.groups.unassignedMembers}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-3 py-2">
          {/* Search Input */}
          <div className="relative">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder={t.people.searchPlaceholder}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className="pl-9 h-9 text-xs sm:text-sm"
              autoFocus
            />
            {isSearching && (
              <Loader2 className="absolute right-3 top-2.5 h-4 w-4 animate-spin text-muted-foreground" />
            )}
          </div>

          {/* Selected Candidates Badges */}
          {selectedPersons.length > 0 && (
            <div className="flex flex-wrap gap-1.5 p-2 bg-muted/40 rounded-md border border-border/60 max-h-24 overflow-y-auto">
              {selectedPersons.map((p) => (
                <Badge
                  key={p.id}
                  variant="secondary"
                  className="gap-1 px-2 py-0.5 text-xs font-normal"
                >
                  <span className="font-medium text-foreground">{p.fullName}</span>
                  {p.badgeNoOriginal && (
                    <span className="font-mono text-muted-foreground text-xs">
                      ({p.badgeNoOriginal})
                    </span>
                  )}
                  <button
                    type="button"
                    onClick={() => removeCandidate(p.id)}
                    className="hover:text-destructive focus:outline-none ml-0.5 rounded-full"
                    aria-label={`${t.common.delete} ${p.fullName}`}
                  >
                    <X className="h-3 w-3" />
                  </button>
                </Badge>
              ))}
            </div>
          )}

          {/* Candidates List */}
          <div className="border rounded-md overflow-hidden bg-background">
            <div className="flex items-center justify-between px-3 py-1.5 bg-muted/40 border-b border-border text-xs">
              <div className="flex items-center gap-2">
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
                  disabled={isSearching || candidates.length === 0}
                  ariaLabel="দৃশ্যমান সকল আনসার নির্বাচন করুন"
                />
                <span className="font-medium text-foreground">
                  {t.groupDetails.selectAll}
                </span>
              </div>
              {selection.selectedIds.length > 0 && (
                <span className="text-muted-foreground tabular-nums">
                  {enToBnDigits(selection.selectedIds.length)} জন নির্বাচিত
                  {selection.hiddenSelectedCount > 0
                    ? ` (${enToBnDigits(selection.visibleSelectedCount)} দৃশ্যমান)`
                    : ""}
                </span>
              )}
            </div>
            <Command shouldFilter={false}>
              <CommandList className="max-h-64 overflow-y-auto p-1">
                {isSearching ? (
                  <div className="flex items-center justify-center p-4 text-xs text-muted-foreground gap-2">
                    <Loader2 className="h-4 w-4 animate-spin text-primary" />
                    <span>{t.command.searching}</span>
                  </div>
                ) : candidates.length === 0 ? (
                  <CommandEmpty className="p-4 text-center text-xs text-muted-foreground">
                    {t.command.notFound}
                  </CommandEmpty>
                ) : (
                  <CommandGroup>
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
                          className="flex items-center gap-3 p-2.5 rounded-lg cursor-pointer hover:bg-muted/70 transition-colors text-xs sm:text-sm select-none"
                        >
                          {/* Checkbox */}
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
                                selection.toggleRow(c.id, idx, shiftKeyRef.current);
                                shiftKeyRef.current = false;
                              }}
                              aria-label={`${c.fullName} নির্বাচন করুন`}
                            />
                          </span>

                          {/* Member Info: 2-line clean layout */}
                          <div className="flex-1 min-w-0 space-y-0.5">
                            {/* Line 1: Full name on left, Badge on right */}
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-semibold text-foreground truncate">
                                {c.fullName}
                              </span>
                              {c.badgeNoOriginal && (
                                <Badge
                                  variant="outline"
                                  className="font-mono text-xs font-medium px-1.5 py-0 h-5 shrink-0 bg-muted/30"
                                >
                                  {c.badgeNoOriginal}
                                </Badge>
                              )}
                            </div>

                            {/* Line 2: Phone • Ansar ID */}
                            <div className="flex items-center gap-2 text-xs text-muted-foreground font-mono">
                              {c.phone ? (
                                <span>{formatBangladeshiPhone(c.phone)}</span>
                              ) : (
                                <span className="text-muted-foreground/60">—</span>
                              )}
                              {c.ansarId && (
                                <>
                                  <span className="text-muted-foreground/30">•</span>
                                  <span>{t.common.id}: {c.ansarId}</span>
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
          </div>
        </div>

        <DialogFooter className="flex flex-row items-center justify-end gap-3 sm:gap-3 pt-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => handleClose(false)}
            disabled={isPending}
          >
            {t.common.cancel}
          </Button>
          <Button
            type="button"
            size="sm"
            onClick={handleSubmit}
            disabled={selectedPersons.length === 0 || isPending}
            className="gap-1.5"
          >
            {isPending ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <UserPlus className="h-4 w-4" />
            )}
            <span>
              {selectedPersons.length > 0
                ? `${enToBnDigits(selectedPersons.length)} ${t.common.personCount} ${t.common.add}`
                : t.common.add}
            </span>
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
