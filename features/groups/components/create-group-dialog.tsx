"use client";

import { useState, useEffect, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Plus, Search, UserCheck, AlertCircle } from "lucide-react";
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
import { createGroupAction } from "../actions/group-actions";

export interface CandidateLeader {
  id: string;
  fullName: string;
  ansarId: string | null;
  phone: string | null;
  badgeNoOriginal: string | null;
}

interface CreateGroupDialogProps {
  eligibleLeaders: CandidateLeader[];
  canCreate: boolean;
  defaultOpen?: boolean;
}

export function CreateGroupDialog({
  eligibleLeaders,
  canCreate,
  defaultOpen = false,
}: CreateGroupDialogProps) {
  const router = useRouter();
  const [open, setOpen] = useState(defaultOpen);

  useEffect(() => {
    if (defaultOpen) {
      router.replace("/groups", { scroll: false });
    }
  }, [defaultOpen, router]);
  const [search, setSearch] = useState("");
  const [selectedLeaderId, setSelectedLeaderId] = useState<string | null>(null);
  const [slugOverride, setSlugOverride] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  if (!canCreate) {
    return null;
  }

  const filteredCandidates = eligibleLeaders.filter((candidate) => {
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

  const selectedLeader = eligibleLeaders.find((l) => l.id === selectedLeaderId);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedLeaderId) {
      setError("অনুগ্রহ করে একজন গ্রুপ লিডার নির্বাচন করুন।");
      return;
    }

    setError(null);
    startTransition(async () => {
      const result = await createGroupAction({
        leaderPersonId: selectedLeaderId,
        exportSlugOverride: slugOverride.trim() || null,
      });

      if (!result.success) {
        setError(result.error);
        return;
      }

      setOpen(false);
      setSelectedLeaderId(null);
      setSlugOverride("");
      if (result.data?.id) {
        router.push(`/groups/${result.data.id}`);
      } else {
        router.refresh();
      }
    });
  };

  return (
    <>
      <Button onClick={() => setOpen(true)} className="gap-2">
        <Plus className="h-4 w-4" />
        <span>নতুন গ্রুপ তৈরি</span>
      </Button>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-xl max-h-[90vh] flex flex-col">
        <DialogHeader>
          <DialogTitle>নতুন গ্রুপ গঠন</DialogTitle>
          <DialogDescription>
            গ্রুপের জন্য একজন গ্রুপ লিডার নির্বাচন করুন। পরবর্তীতে গ্রুপ বিস্তারিত
            পৃষ্ঠা থেকে সহকারী লিডার এবং সদস্য যুক্ত করা যাবে।
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="flex-1 flex flex-col gap-4 overflow-hidden">
          {error && (
            <Alert variant="destructive">
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}

          {/* Search leader */}
          <div className="space-y-2">
            <Label htmlFor="leader-search">গ্রুপ লিডার খুঁজুন</Label>
            <div className="relative">
              <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input
                id="leader-search"
                placeholder="নাম, আনসার আইডি, ব্যাজ বা ফোন নম্বর দিয়ে খুঁজুন..."
                className="pl-9"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
          </div>

          {/* Candidates list */}
          <div className="flex-1 overflow-y-auto border rounded-md p-2 divide-y max-h-60 min-h-[160px]">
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
                    className={`w-full text-left p-2.5 rounded-sm flex items-center justify-between transition-colors ${
                      isSelected
                        ? "bg-primary/10 border-primary text-primary"
                        : "hover:bg-muted/50"
                    }`}
                  >
                    <div>
                      <div className="font-medium text-foreground">{c.fullName}</div>
                      <div className="text-xs text-muted-foreground flex gap-3 mt-0.5">
                        {c.badgeNoOriginal && (
                          <span>ব্যাজ: {c.badgeNoOriginal}</span>
                        )}
                        {c.ansarId && <span>আইডি: {c.ansarId}</span>}
                        {c.phone && <span>মোবাইল: {c.phone}</span>}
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

          {/* Selected preview */}
          {selectedLeader && (
            <div className="bg-muted/40 p-3 rounded-md border text-xs flex justify-between items-center">
              <div>
                <span className="text-muted-foreground">নির্বাচিত লিডার: </span>
                <span className="font-semibold text-foreground">
                  {selectedLeader.fullName}
                </span>
                {selectedLeader.badgeNoOriginal && (
                  <span className="ml-2 font-mono">
                    (ব্যাজ: {selectedLeader.badgeNoOriginal})
                  </span>
                )}
              </div>
              <Badge variant="outline" className="bg-amber-500/10 text-amber-700 dark:text-amber-400 border-amber-500/30">
                কমলা (গ্রুপ লিডার)
              </Badge>
            </div>
          )}

          {/* Optional Slug Override */}
          <div className="space-y-1.5">
            <Label htmlFor="slug-override">
              এক্সপোর্ট শিট/ফাইলের নাম (ঐচ্ছিক ওভাররাইড)
            </Label>
            <Input
              id="slug-override"
              placeholder="যেমন: platoon_1 (ফাঁকা রাখলে ব্যাজ ও নাম থেকে তৈরি হবে)"
              value={slugOverride}
              onChange={(e) => setSlugOverride(e.target.value)}
            />
            <p className="text-xs text-muted-foreground">
              ডিফল্টভাবে গ্রুপ লিডারের ব্যাজ এবং ইংরেজি নাম দিয়ে এক্সপোর্ট স্লাগ তৈরি
              হয় (যেমন: 2-nazmus_sakib)।
            </p>
          </div>

          <DialogFooter className="pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setOpen(false)}
              disabled={isPending}
            >
              বাতিল
            </Button>
            <Button type="submit" disabled={!selectedLeaderId || isPending}>
              {isPending ? "তৈরি হচ্ছে..." : "গ্রুপ সংরক্ষণ ও অগ্রসর"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
    </>
  );
}
