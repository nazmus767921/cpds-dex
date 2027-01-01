"use client";

import { useState, useEffect, useMemo, useTransition } from "react";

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
import {
  UserSettingsIcon,
  SearchIcon,
  ErrorCircleIcon,
  UserCheckIcon,
  SpinnerIcon,
  CloseIcon,
} from "@/lib/icons";
import { Badge } from "@/components/ui/badge";
import {
  updateGroupLeaderAction,
  searchEligibleLeadersAction,
} from "../actions/group-actions";
import { useI18n } from "@/lib/i18n";
import type { CandidateLeader } from "./create-group-dialog";

interface EditLeaderDialogProps {
  groupId: string;
  currentLeaderId: string;
  currentLeaderName: string;
  eligibleLeaders: CandidateLeader[];
  canEdit: boolean;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  trigger?: React.ReactNode | null;
}

export function EditLeaderDialog({
  groupId,
  currentLeaderId,
  currentLeaderName,
  eligibleLeaders,
  canEdit,
  open: controlledOpen,
  onOpenChange: setControlledOpen,
  trigger,
}: EditLeaderDialogProps) {
  const [internalOpen, setInternalOpen] = useState(false);
  const { t } = useI18n();
  const [search, setSearch] = useState("");
  const [searchResults, setSearchResults] = useState<CandidateLeader[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [selectedCandidateRecord, setSelectedCandidateRecord] =
    useState<CandidateLeader | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const isControlled = controlledOpen !== undefined;
  const isOpen = isControlled ? controlledOpen : internalOpen;

  // Debounced search for eligible leaders
  useEffect(() => {
    const trimmed = search.trim();
    if (!trimmed) {
      setSearchResults([]);
      setIsSearching(false);
      return;
    }

    setIsSearching(true);
    const timer = setTimeout(async () => {
      try {
        const result = await searchEligibleLeadersAction({
          query: trimmed,
          limit: 30,
        });
        if (result.success && result.data) {
          setSearchResults(result.data);
        }
      } catch (err) {
        console.error("Leader search failed:", err);
      } finally {
        setIsSearching(false);
      }
    }, 250);

    return () => clearTimeout(timer);
  }, [search]);

  const handleOpenChange = (newOpen: boolean) => {
    if (newOpen) {
      setSelectedCandidateRecord(null);
      setSearch("");
      setSearchResults([]);
      setError(null);
    }
    if (isControlled) {
      setControlledOpen?.(newOpen);
    } else {
      setInternalOpen(newOpen);
    }
  };

  const filteredCandidates = useMemo(() => {
    const base = search.trim() ? searchResults : eligibleLeaders;
    return base.filter((candidate) => candidate.id !== currentLeaderId);
  }, [eligibleLeaders, search, searchResults, currentLeaderId]);

  if (!canEdit) {
    return null;
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedCandidateRecord) {
      setError("অনুগ্রহ করে নতুন গ্রুপ লিডার নির্বাচন করুন।");
      return;
    }

    setError(null);
    startTransition(async () => {
      const result = await updateGroupLeaderAction({
        groupId,
        leaderPersonId: selectedCandidateRecord.id,
      });

      if (!result.success) {
        setError(result.error);
        return;
      }

      handleOpenChange(false);
      setSelectedCandidateRecord(null);
    });
  };

  return (
    <>
      {trigger !== undefined ? (
        trigger
      ) : (
        <Button
          variant="outline"
          size="sm"
          onClick={() => handleOpenChange(true)}
          className="gap-1.5"
        >
          <UserSettingsIcon className="h-4 w-4" />
          <span>{t.groupDetails.changeLeader}</span>
        </Button>
      )}

      <Dialog open={isOpen} onOpenChange={handleOpenChange}>
        <DialogContent className="max-w-xl max-h-[90vh] flex flex-col">
          <DialogHeader>
            <DialogTitle>{t.groupDetails.changeLeader}</DialogTitle>
            <DialogDescription>
              {t.groupDetails.changeLeaderDesc.replace("{name}", currentLeaderName)}
            </DialogDescription>
          </DialogHeader>

          <form
            onSubmit={handleSubmit}
            className="flex-1 flex flex-col gap-4 overflow-hidden"
          >
            {error && (
              <Alert variant="destructive">
                <ErrorCircleIcon className="h-4 w-4" />
                <AlertDescription>{error}</AlertDescription>
              </Alert>
            )}

            <div className="space-y-2">
              <Label htmlFor="edit-leader-search">{t.groupDetails.searchLeader}</Label>
              <div className="relative">
                <SearchIcon className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground pointer-events-none" />
                <Input
                  id="edit-leader-search"
                  placeholder={t.groupDetails.searchLeaderPlaceholder}
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="pl-9 pr-9"
                />
                {isSearching ? (
                  <SpinnerIcon className="absolute right-2.5 top-2.5 h-4 w-4 animate-spin text-muted-foreground" />
                ) : search.trim().length > 0 ? (
                  <button
                    type="button"
                    onClick={() => setSearch("")}
                    className="absolute right-2.5 top-2.5 text-muted-foreground hover:text-foreground p-0.5 rounded-sm focus-visible:outline-ring"
                    aria-label={t.common.clear}
                  >
                    <CloseIcon className="h-4 w-4" />
                  </button>
                ) : null}
              </div>
            </div>

            {selectedCandidateRecord && (
              <div className="p-3 bg-primary/5 rounded-md border border-primary/20 flex items-center justify-between">
                <div>
                  <span className="text-xs font-semibold text-primary block">
                    {t.groupDetails.selectedNewLeader}
                  </span>
                  <div className="text-sm font-bold text-foreground">
                    {selectedCandidateRecord.fullName}
                  </div>
                  <div className="text-xs text-muted-foreground">
                    {selectedCandidateRecord.ansarId
                      ? `${t.common.id}: ${selectedCandidateRecord.ansarId}`
                      : ""}
                    {selectedCandidateRecord.phone
                      ? ` • ${selectedCandidateRecord.phone}`
                      : ""}
                  </div>
                </div>
                {selectedCandidateRecord.badgeNoOriginal && (
                  <Badge variant="outline" className="font-mono font-bold">
                    {selectedCandidateRecord.badgeNoOriginal}
                  </Badge>
                )}
              </div>
            )}

            <div className="flex-1 overflow-y-auto border rounded-md p-1 min-h-[160px] max-h-[220px]">
              {filteredCandidates.length === 0 ? (
                <div className="text-center py-8 text-sm text-muted-foreground">
                  {search.trim().length > 0
                    ? `"${search}" ${t.groupDetails.tryOtherSearchTerm}`
                    : t.groupDetails.noEligibleCandidates}
                </div>
              ) : (
                <div className="space-y-1">
                  {filteredCandidates.map((candidate) => {
                    const isSelected = candidate.id === selectedCandidateRecord?.id;
                    return (
                      <button
                        type="button"
                        key={candidate.id}
                        onClick={() => setSelectedCandidateRecord(candidate)}
                        className={`w-full text-left p-2.5 rounded-md flex items-center justify-between text-sm transition-colors ${
                          isSelected
                            ? "bg-primary text-primary-foreground"
                            : "hover:bg-muted"
                        }`}
                      >
                        <div className="flex flex-col">
                          <span className="font-semibold">
                            {candidate.fullName}
                          </span>
                          <span
                            className={`text-xs ${
                              isSelected
                                ? "text-primary-foreground/80"
                                : "text-muted-foreground"
                            }`}
                          >
                            {candidate.ansarId ? `${t.common.id}: ${candidate.ansarId}` : ""}
                            {candidate.phone ? ` • ${candidate.phone}` : ""}
                          </span>
                        </div>
                        <div className="flex items-center gap-2">
                          {candidate.badgeNoOriginal && (
                            <Badge
                              variant={isSelected ? "secondary" : "outline"}
                              className="font-mono text-xs"
                            >
                              {candidate.badgeNoOriginal}
                            </Badge>
                          )}
                          {isSelected && <UserCheckIcon className="h-4 w-4" />}
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            <DialogFooter className="pt-2 border-t">
              <Button
                type="button"
                variant="outline"
                onClick={() => handleOpenChange(false)}
                disabled={isPending}
              >
                {t.common.cancel}
              </Button>
              <Button
                type="submit"
                disabled={isPending || !selectedCandidateRecord}
              >
                {isPending ? t.common.saving : t.groupDetails.changeLeader}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}
