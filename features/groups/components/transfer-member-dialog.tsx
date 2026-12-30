"use client";

import { useState, useTransition, useMemo } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  ArrowRightLeft,
  AlertCircle,
  Search,
  Check,
  X,
  Loader2,
  Users,
  Shield,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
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
import { transferMemberAction } from "../actions/group-actions";
import type { GroupListItem } from "../services/group-service";
import { enToBnDigits } from "@/domain/reports/badge-type-mapper";
import { useI18n } from "@/lib/i18n";

interface TransferMemberDialogProps {
  currentGroupId: string;
  personId: string;
  personName: string;
  personBadgeNo?: string | null;
  allGroups: GroupListItem[];
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function TransferMemberDialog({
  currentGroupId,
  personId,
  personName,
  personBadgeNo,
  allGroups,
  open,
  onOpenChange,
}: TransferMemberDialogProps) {
  const router = useRouter();
  const [targetGroupId, setTargetGroupId] = useState<string>("");
  const [searchQuery, setSearchQuery] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const { t, locale } = useI18n();

  // All available groups except the current one (not restricted)
  const destinationGroups = useMemo(
    () => allGroups.filter((g) => g.id !== currentGroupId),
    [allGroups, currentGroupId]
  );

  // Real-time multi-field search across leader name, badge, ansarId, slug
  const filteredGroups = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return destinationGroups;
    return destinationGroups.filter((g) => {
      const leaderName = (g.leader.fullName || "").toLowerCase();
      const leaderBadge = (g.leader.badgeNoOriginal || "").toLowerCase();
      const ansarId = (g.leader.ansarId || "").toLowerCase();
      const slug = (g.computedExportSlug || "").toLowerCase();
      const asstName = (g.assistantLeader?.fullName || "").toLowerCase();
      return (
        leaderName.includes(q) ||
        leaderBadge.includes(q) ||
        ansarId.includes(q) ||
        slug.includes(q) ||
        asstName.includes(q)
      );
    });
  }, [destinationGroups, searchQuery]);

  const selectedGroup = useMemo(
    () => destinationGroups.find((g) => g.id === targetGroupId),
    [destinationGroups, targetGroupId]
  );

  const handleClose = (newOpen: boolean) => {
    if (!newOpen) {
      setTargetGroupId("");
      setSearchQuery("");
      setError(null);
    }
    onOpenChange(newOpen);
  };

  const handleTransfer = () => {
    if (!targetGroupId) {
      setError("অনুগ্রহ করে একটি গন্তব্য গ্রুপ নির্বাচন করুন।");
      return;
    }

    setError(null);
    startTransition(async () => {
      const result = await transferMemberAction({
        sourceGroupId: currentGroupId,
        targetGroupId,
        personId,
      });

      if (!result.success) {
        setError(result.error);
        return;
      }

      const targetLeader = selectedGroup?.leader.fullName || "নতুন";
      toast.success(
        `${personName} সফলভাবে ${targetLeader}-এর গ্রুপে স্থানান্তরিত হয়েছেন`
      );
      handleClose(false);
      router.refresh();
    });
  };

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent showCloseButton={false} className="sm:max-w-lg p-0 gap-0 overflow-hidden">
        {/* Spotlight Command Header */}
        <DialogHeader className="p-5 pb-3 border-b bg-muted/20">
          <div className="flex items-start justify-between gap-3">
            <div className="space-y-1">
              <DialogTitle className="flex items-center gap-2 text-base font-bold">
                <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-primary/10 text-primary">
                  <ArrowRightLeft className="h-4 w-4" />
                </span>
                <span>{t.groupDetails.transferTitle}</span>
              </DialogTitle>
              <DialogDescription className="text-xs text-muted-foreground flex items-center gap-1.5 pt-0.5 flex-wrap">
                <span>{t.groupDetails.transferCandidateLabel}</span>
                <span className="font-semibold text-foreground">
                  {personName}
                </span>
                {personBadgeNo && (
                  <Badge
                    variant="outline"
                    className="font-mono tabular-nums text-[11px] px-1.5 py-0 h-4.5 bg-background font-medium"
                  >
                    {locale === "en" ? `Badge ${personBadgeNo}` : `ব্যাজ ${personBadgeNo}`}
                  </Badge>
                )}
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        {/* Search Bar */}
        <div className="p-3 border-b bg-background">
          <div className="relative">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder={t.groupDetails.transferSearchPlaceholder}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-9 pr-8 h-9 text-xs sm:text-sm bg-muted/30 focus-visible:bg-background"
              autoFocus
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                className="absolute right-2.5 top-2.5 text-muted-foreground hover:text-foreground"
                aria-label={locale === "en" ? "Clear search" : "অনুসন্ধান মুছুন"}
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>

        {/* Error Alert if any */}
        {error && (
          <div className="px-4 pt-3">
            <Alert variant="destructive" className="py-2 text-xs">
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          </div>
        )}

        {/* Destination Groups List */}
        <div className="max-h-72 overflow-y-auto p-2 space-y-1 bg-background">
          {filteredGroups.length === 0 ? (
            <div className="py-10 text-center text-xs text-muted-foreground space-y-1">
              <Users className="h-8 w-8 mx-auto text-muted-foreground/40 stroke-[1.5]" />
              <p className="font-medium text-foreground">{locale === "en" ? "No groups found" : "কোনো গ্রুপ পাওয়া যায়নি"}</p>
              <p className="text-[11px]">
                {searchQuery.trim()
                  ? locale === "en"
                    ? `No active leader matches "${searchQuery}".`
                    : `"${searchQuery}" এর সাথে মিলে এমন কোনো সক্রিয় লিডার নেই।`
                  : locale === "en"
                  ? "No active groups available for transfer."
                  : "স্থানান্তরের জন্য কোনো সক্রিয় গ্রুপ বিদ্যমান নেই।"}
              </p>
            </div>
          ) : (
            filteredGroups.map((g) => {
              const isSelected = g.id === targetGroupId;
              return (
                <div
                  key={g.id}
                  role="button"
                  tabIndex={0}
                  onClick={() => {
                    setTargetGroupId(g.id);
                    setError(null);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      setTargetGroupId(g.id);
                      setError(null);
                    }
                  }}
                  className={`group relative flex items-center justify-between gap-3 p-3 rounded-lg border cursor-pointer transition-[color,background-color,border-color] duration-150 text-xs sm:text-sm outline-none focus-visible:ring-2 focus-visible:ring-primary ${
                    isSelected
                      ? "bg-primary/10 border-primary ring-1 ring-primary/40 text-foreground"
                      : "border-border/60 hover:bg-muted/50 hover:border-border"
                  }`}
                >
                  {/* Left: Radio checkmark & Leader Info */}
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className={`h-4 w-4 rounded-full border flex items-center justify-center shrink-0 transition-colors ${
                        isSelected
                          ? "bg-primary border-primary text-primary-foreground"
                          : "border-muted-foreground/40 bg-background group-hover:border-primary/60"
                      }`}
                    >
                      {isSelected && <Check className="h-2.5 w-2.5 stroke-[3]" />}
                    </div>

                    <div className="space-y-0.5 min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-foreground truncate">
                          {g.leader.fullName}
                        </span>
                        {g.leader.badgeNoOriginal && (
                          <Badge
                            variant="outline"
                            className="font-mono tabular-nums text-[10px] px-1.5 py-0 h-4 bg-muted/40 font-medium shrink-0"
                          >
                            ব্যাজ {g.leader.badgeNoOriginal}
                          </Badge>
                        )}
                      </div>

                      <div className="flex items-center gap-2 text-[11px] text-muted-foreground">
                        {g.leader.ansarId && (
                          <span>আইডি: {g.leader.ansarId}</span>
                        )}
                        {g.assistantLeader?.fullName && (
                          <>
                            {g.leader.ansarId && <span>•</span>}
                            <span className="flex items-center gap-1 truncate">
                              <Shield className="h-3 w-3 text-muted-foreground/70" />
                              সহকারী: {g.assistantLeader.fullName}
                            </span>
                          </>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Right: Member Count */}
                  <div className="shrink-0">
                    <Badge
                      variant={isSelected ? "default" : "secondary"}
                      className="font-mono tabular-nums text-[11px] px-2 py-0.5"
                    >
                      {locale === "en" ? `${enToBnDigits(g.memberCount)} members` : `${enToBnDigits(g.memberCount)} জন আনসার`}
                    </Badge>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Footer */}
        <DialogFooter className="p-3.5 bg-muted/20 border-t flex flex-row items-center justify-between gap-2 sm:gap-2">
          <div className="text-[11px] text-muted-foreground hidden sm:flex items-center gap-1.5 font-mono">
            <kbd className="px-1.5 py-0.5 bg-background border rounded text-[10px] shadow-2xs">
              Esc
            </kbd>
            <span>{t.groupDetails.cancel}</span>
            <span className="text-muted-foreground/40">•</span>
            <kbd className="px-1.5 py-0.5 bg-background border rounded text-[10px] shadow-2xs">
              ↵
            </kbd>
            <span>{locale === "en" ? "Transfer" : "স্থানান্তর"}</span>
          </div>

          <div className="flex items-center gap-2 ml-auto">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => handleClose(false)}
              disabled={isPending}
            >
              {t.groupDetails.cancel}
            </Button>
            <Button
              type="button"
              size="sm"
              onClick={handleTransfer}
              disabled={!targetGroupId || isPending || destinationGroups.length === 0}
              className="gap-1.5 min-w-32"
            >
              {isPending ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  <span>{t.groupDetails.transferring}</span>
                </>
              ) : (
                <>
                  <ArrowRightLeft className="h-3.5 w-3.5" />
                  <span>
                    {selectedGroup
                      ? locale === "en"
                        ? `Transfer to ${selectedGroup.leader.fullName}'s group`
                        : `${selectedGroup.leader.fullName}-এর গ্রুপে স্থানান্তর`
                      : t.groupDetails.transferConfirmButton}
                  </span>
                </>
              )}
            </Button>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
