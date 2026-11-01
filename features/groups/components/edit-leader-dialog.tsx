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
}

export function EditLeaderDialog({
  groupId,
  currentLeaderId,
  currentLeaderName,
  eligibleLeaders,
  canEdit,
}: EditLeaderDialogProps) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [selectedLeaderId, setSelectedLeaderId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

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

  const selectedCandidate = eligibleLeaders.find((l) => l.id === selectedLeaderId);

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

      setOpen(false);
      setSelectedLeaderId(null);
    });
  };

  return (
    <>
      <Button
        variant="outline"
        size="sm"
        onClick={() => {
          setSelectedLeaderId(null);
          setOpen(true);
        }}
        className="gap-1.5"
      >
        <UserCog className="h-4 w-4" />
        <span>লিডার পরিবর্তন</span>
      </Button>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-lg max-h-[85vh] flex flex-col">
          <DialogHeader>
            <DialogTitle>গ্রুপ লিডার পরিবর্তন</DialogTitle>
            <DialogDescription>
              বর্তমান লিডার <span className="font-semibold text-foreground">{currentLeaderName}</span>।
              নতুন একজন যোগ্য ব্যক্তি নির্বাচন করুন যিনি অন্য কোনো সক্রিয় গ্রুপের
              দায়িত্বে নেই।
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSubmit} className="flex-1 flex flex-col gap-4 overflow-hidden">
            {error && (
              <Alert variant="destructive">
                <AlertCircle className="h-4 w-4" />
                <AlertDescription>{error}</AlertDescription>
              </Alert>
            )}

            <div className="space-y-1.5">
              <Label htmlFor="search-new-leader">নতুন লিডার খুঁজুন</Label>
              <div className="relative">
                <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
                <Input
                  id="search-new-leader"
                  placeholder="নাম, আনসার আইডি বা ব্যাজ দিয়ে খুঁজুন..."
                  className="pl-9"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
              </div>
            </div>

            <div className="flex-1 overflow-y-auto border rounded-md p-2 divide-y max-h-52 min-h-[140px]">
              {filteredCandidates.length === 0 ? (
                <div className="p-4 text-center text-sm text-muted-foreground">
                  কোনো যোগ্য প্রার্থী পাওয়া যায়নি।
                </div>
              ) : (
                filteredCandidates.map((c) => {
                  const isSelected = selectedLeaderId === c.id;
                  return (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => setSelectedLeaderId(c.id)}
                      className={`w-full text-left p-2 rounded-sm flex items-center justify-between transition-colors ${
                        isSelected
                          ? "bg-primary/10 border-primary text-primary"
                          : "hover:bg-muted/50"
                      }`}
                    >
                      <div>
                        <div className="font-medium text-foreground">{c.fullName}</div>
                        <div className="text-xs text-muted-foreground flex gap-3 mt-0.5">
                          {c.badgeNoOriginal && <span>ব্যাজ: {c.badgeNoOriginal}</span>}
                          {c.ansarId && <span>আইডি: {c.ansarId}</span>}
                        </div>
                      </div>
                      {isSelected && (
                        <Badge variant="default" className="gap-1">
                          <UserCheck className="h-3 w-3" />
                          নির্বাচিত
                        </Badge>
                      )}
                    </button>
                  );
                })
              )}
            </div>

            {selectedCandidate && (
              <div className="bg-muted/40 p-2.5 rounded-md border text-xs flex justify-between items-center">
                <div>
                  <span className="text-muted-foreground">নির্বাচিত নতুন লিডার: </span>
                  <span className="font-semibold text-foreground">
                    {selectedCandidate.fullName}
                  </span>
                </div>
                <Badge variant="outline" className="bg-amber-500/10 text-amber-700 dark:text-amber-400 border-amber-500/30">
                  কমলা
                </Badge>
              </div>
            )}

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setOpen(false)}
                disabled={isPending}
              >
                বাতিল
              </Button>
              <Button type="submit" disabled={!selectedLeaderId || isPending}>
                {isPending ? "হালনাগাদ হচ্ছে..." : "লিডার নিশ্চিত করুন"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}
