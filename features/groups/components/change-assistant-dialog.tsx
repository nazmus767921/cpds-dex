"use client";

import { useState, useTransition } from "react";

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
  ShieldCheckIcon,
  SearchIcon,
  ErrorCircleIcon,
  UserCheckIcon,
  ShieldOffIcon,
} from "@/lib/icons";
import { Badge } from "@/components/ui/badge";
import {
  setAssistantGroupLeaderAction,
  demoteAssistantGroupLeaderAction,
} from "../actions/group-actions";
import type { GroupRosterMember } from "../services/group-service";
import { toast } from "sonner";
import { useI18n } from "@/lib/i18n";

interface ChangeAssistantDialogProps {
  groupId: string;
  currentAssistantPersonId?: string;
  rosterMembers: GroupRosterMember[];
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function ChangeAssistantDialog({
  groupId,
  currentAssistantPersonId,
  rosterMembers,
  open,
  onOpenChange,
}: ChangeAssistantDialogProps) {
  const [search, setSearch] = useState("");
  const [selectedPersonId, setSelectedPersonId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const { t, locale } = useI18n();

  const currentAssistant = rosterMembers.find(
    (m) => m.personId === currentAssistantPersonId
  );

  const handleOpenChange = (newOpen: boolean) => {
    if (newOpen) {
      setSelectedPersonId(null);
      setSearch("");
      setError(null);
    }
    onOpenChange(newOpen);
  };

  const filteredCandidates = rosterMembers.filter((m) => {
    if (!search.trim()) return true;
    const term = search.toLowerCase();
    return (
      m.name.toLowerCase().includes(term) ||
      (m.ansarId && m.ansarId.toLowerCase().includes(term)) ||
      (m.badgeNo && m.badgeNo.toLowerCase().includes(term)) ||
      (m.phone && m.phone.includes(term))
    );
  });

  const selectedCandidate = rosterMembers.find(
    (m) => m.personId === selectedPersonId
  );

  const handleRemoveAssistant = () => {
    if (!currentAssistant) return;

    setError(null);
    startTransition(async () => {
      const result = await demoteAssistantGroupLeaderAction({
        groupId,
        personId: currentAssistant.personId,
      });

      if (!result.success) {
        setError(result.error);
        return;
      }

      const previousAssistant = currentAssistant;
      toast.success(
        `${previousAssistant.name}-কে সহকারী গ্রুপ লিডার থেকে সরিয়ে সাধারণ আনসার করা হয়েছে`,
        {
          action: {
            label: "পূর্বাবস্থা",
            onClick: async () => {
              const restoreRes = await setAssistantGroupLeaderAction({
                groupId,
                personId: previousAssistant.personId,
              });
              if (restoreRes.success) {
                toast.success(
                  `${previousAssistant.name}-কে পুনরায় সহকারী করা হয়েছে`
                );
              } else {
                toast.error(
                  restoreRes.error || "পূর্বাবস্থায় ফিরিয়ে আনা যায়নি"
                );
              }
            },
          },
        }
      );
      handleOpenChange(false);
    });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedPersonId) {
      setError("অনুগ্রহ করে একজন সহকারী গ্রুপ লিডার নির্বাচন করুন।");
      return;
    }

    setError(null);
    startTransition(async () => {
      const result = await setAssistantGroupLeaderAction({
        groupId,
        personId: selectedPersonId,
      });

      if (!result.success) {
        setError(result.error);
        return;
      }

      const previousAssistant = currentAssistant;
      const promotedPersonId = selectedPersonId;
      toast.success(
        `${selectedCandidate?.name || "আনসারকে"} সহকারী গ্রুপ লিডার হিসেবে নির্ধারণ করা হয়েছে`,
        {
          action: {
            label: "পূর্বাবস্থা",
            onClick: async () => {
              if (previousAssistant) {
                await setAssistantGroupLeaderAction({
                  groupId,
                  personId: previousAssistant.personId,
                });
                toast.success(
                  `${previousAssistant.name}-কে পুনরায় সহকারী করা হয়েছে`
                );
              } else {
                await demoteAssistantGroupLeaderAction({
                  groupId,
                  personId: promotedPersonId,
                });
                toast.success("সহকারী নির্ধারণ পূর্বাবস্থায় ফিরিয়ে আনা হয়েছে");
              }
            },
          },
        }
      );
      handleOpenChange(false);
    });
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="max-w-lg max-h-[85vh] flex flex-col sm:p-6 p-5">
        <DialogHeader>
          <DialogTitle>{t.groupDetails.changeAsstTitle}</DialogTitle>
          <DialogDescription>
            {t.groupDetails.changeAsstDesc}
          </DialogDescription>
        </DialogHeader>

        <form
          onSubmit={handleSubmit}
          className="flex-1 flex flex-col gap-3.5 min-h-0 pt-0.5"
        >
          {error && (
            <Alert variant="destructive">
              <ErrorCircleIcon className="h-4 w-4" />
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}

          <div className="px-1 pt-1 pb-0.5">
            <div className="relative">
              <SearchIcon className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground pointer-events-none" />
              <Input
                placeholder={t.groupDetails.searchCandidatePlaceholder}
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-9 text-base sm:text-sm h-9"
              />
            </div>
          </div>

          <div className="flex-1 overflow-y-auto border border-border rounded-md p-1 min-h-[160px] max-h-[260px]">
            {filteredCandidates.length === 0 ? (
              <div className="text-center py-8 text-sm text-muted-foreground">
                {t.groupDetails.noCandidateFound}
              </div>
            ) : (
              <div className="space-y-1">
                {filteredCandidates.map((candidate) => {
                  const isCurrentAssistant =
                    candidate.personId === currentAssistantPersonId;
                  const isSelected = candidate.personId === selectedPersonId;

                  return (
                    <button
                      type="button"
                      key={candidate.id}
                      onClick={() => setSelectedPersonId(candidate.personId)}
                      className={`w-full text-left p-2.5 rounded-md flex items-center justify-between text-sm transition-colors ${
                        isSelected
                          ? "bg-primary text-primary-foreground font-medium"
                          : "hover:bg-muted text-foreground"
                      }`}
                    >
                      <div className="flex flex-col">
                        <div className="flex items-center gap-2">
                          <span className="font-semibold">{candidate.name}</span>
                          {isCurrentAssistant && (
                            <Badge
                              variant="outline"
                              className={`text-xs ${
                                isSelected
                                  ? "border-primary-foreground/40 text-primary-foreground"
                                  : "border-primary/40 text-primary"
                              }`}
                            >
                              {t.groupDetails.currentAssistantBadge}
                            </Badge>
                          )}
                        </div>
                        <span
                          className={`text-xs ${
                            isSelected
                              ? "text-primary-foreground/80"
                              : "text-muted-foreground"
                          }`}
                        >
                          {candidate.ansarId ? `${locale === "en" ? "ID: " : "আইডি: "}${candidate.ansarId}` : ""}
                          {candidate.phone ? ` • ${candidate.phone}` : ""}
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        {candidate.badgeNo && (
                          <Badge
                            variant={isSelected ? "secondary" : "outline"}
                            className="font-mono text-xs"
                          >
                            {candidate.badgeNo}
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

          <DialogFooter className="pt-2 border-t flex flex-wrap items-center justify-between gap-2 sm:justify-between">
            <div>
              {currentAssistant && (
                <Button
                  type="button"
                  variant="outline"
                  onClick={handleRemoveAssistant}
                  disabled={isPending}
                  className="gap-1.5 text-destructive hover:text-destructive hover:bg-destructive/10 border-destructive/30"
                >
                  <ShieldOffIcon className="h-4 w-4" />
                  <span>{t.groupDetails.removeAssistantAction}</span>
                </Button>
              )}
            </div>
            <div className="flex items-center gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => handleOpenChange(false)}
                disabled={isPending}
              >
                {t.groupDetails.cancel}
              </Button>
              <Button
                type="submit"
                disabled={isPending || !selectedPersonId}
                className="gap-1.5"
              >
                <ShieldCheckIcon className="h-4 w-4" />
                <span>{isPending ? t.groupDetails.assigning : t.groupDetails.assignAssistantButton}</span>
              </Button>
            </div>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
