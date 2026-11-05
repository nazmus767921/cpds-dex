"use client";

import { useState, useTransition } from "react";
import { UserCog, Search, AlertCircle, UserCheck } from "lucide-react";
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
import { updateGroupLeaderAction } from "../actions/group-actions";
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
  const [search, setSearch] = useState("");
  const [selectedLeaderId, setSelectedLeaderId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const isControlled = controlledOpen !== undefined;
  const isOpen = isControlled ? controlledOpen : internalOpen;

  const handleOpenChange = (newOpen: boolean) => {
    if (newOpen) {
      setSelectedLeaderId(null);
      setSearch("");
      setError(null);
    }
    if (isControlled) {
      setControlledOpen?.(newOpen);
    } else {
      setInternalOpen(newOpen);
    }
  };

  if (!canEdit) {
    return null;
  }

  const filteredCandidates = eligibleLeaders.filter((candidate) => {
    if (candidate.id === currentLeaderId) return false;
    if (!search.trim()) return true;
    const term = search.toLowerCase();
    return (
      candidate.fullName.toLowerCase().includes(term) ||
      (candidate.ansarId && candidate.ansarId.toLowerCase().includes(term)) ||
      (candidate.badgeNoOriginal &&
        candidate.badgeNoOriginal.toLowerCase().includes(term)) ||
      (candidate.phone && candidate.phone.includes(term))
    );
  });

  const selectedCandidate = eligibleLeaders.find(
    (l) => l.id === selectedLeaderId
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedLeaderId) {
      setError("অনুগ্রহ করে নতুন গ্রুপ লিডার নির্বাচন করুন।");
      return;
    }

    setError(null);
    startTransition(async () => {
      const result = await updateGroupLeaderAction({
        groupId,
        leaderPersonId: selectedLeaderId,
      });

      if (!result.success) {
        setError(result.error);
        return;
      }

      handleOpenChange(false);
      setSelectedLeaderId(null);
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
          <UserCog className="h-4 w-4" />
          <span>লিডার পরিবর্তন</span>
        </Button>
      )}

      <Dialog open={isOpen} onOpenChange={handleOpenChange}>
        <DialogContent className="max-w-xl max-h-[90vh] flex flex-col">
          <DialogHeader>
            <DialogTitle>গ্রুপ লিডার পরিবর্তন</DialogTitle>
            <DialogDescription>
              বর্তমান লিডার: <strong>{currentLeaderName}</strong>। নতুন লিডার
              নির্বাচন করলে পূর্বের লিডার পদবীন আনসার তালিকায় ফেরত যাবে।
            </DialogDescription>
          </DialogHeader>

          <form
            onSubmit={handleSubmit}
            className="flex-1 flex flex-col gap-4 overflow-hidden"
          >
            {error && (
              <Alert variant="destructive">
                <AlertCircle className="h-4 w-4" />
                <AlertDescription>{error}</AlertDescription>
              </Alert>
            )}

            <div className="space-y-2">
              <Label htmlFor="leader-search">নতুন লিডার খুঁজুন</Label>
              <div className="relative">
                <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
                <Input
                  id="leader-search"
                  placeholder="নাম, আনসার আইডি, ব্যাজ বা ফোন নম্বর দিয়ে খুঁজুন..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="pl-9"
                />
              </div>
            </div>

            {selectedCandidate && (
              <div className="p-3 bg-primary/5 rounded-md border border-primary/20 flex items-center justify-between">
                <div>
                  <span className="text-xs font-semibold text-primary block">
                    নির্বাচিত নতুন লিডার
                  </span>
                  <div className="text-sm font-bold text-foreground">
                    {selectedCandidate.fullName}
                  </div>
                  <div className="text-xs text-muted-foreground">
                    {selectedCandidate.ansarId
                      ? `আইডি: ${selectedCandidate.ansarId}`
                      : ""}
                    {selectedCandidate.phone
                      ? ` • ${selectedCandidate.phone}`
                      : ""}
                  </div>
                </div>
                {selectedCandidate.badgeNoOriginal && (
                  <Badge variant="outline" className="font-mono font-bold">
                    {selectedCandidate.badgeNoOriginal}
                  </Badge>
                )}
              </div>
            )}

            <div className="flex-1 overflow-y-auto border rounded-md p-1 min-h-[160px] max-h-[220px]">
              {filteredCandidates.length === 0 ? (
                <div className="text-center py-8 text-sm text-muted-foreground">
                  কোনো উপযুক্ত প্রার্থী পাওয়া যায়নি
                </div>
              ) : (
                <div className="space-y-1">
                  {filteredCandidates.map((candidate) => {
                    const isSelected = candidate.id === selectedLeaderId;
                    return (
                      <button
                        type="button"
                        key={candidate.id}
                        onClick={() => setSelectedLeaderId(candidate.id)}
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
                            {candidate.ansarId ? `আইডি: ${candidate.ansarId}` : ""}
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
                          {isSelected && <UserCheck className="h-4 w-4" />}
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
                বাতিল
              </Button>
              <Button
                type="submit"
                disabled={isPending || !selectedLeaderId}
              >
                {isPending ? "হালনাগাদ হচ্ছে..." : "লিডার পরিবর্তন করুন"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}
