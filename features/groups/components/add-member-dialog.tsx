"use client";

import { useState, useTransition } from "react";
import { UserPlus, Search, AlertCircle, UserCheck } from "lucide-react";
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { addMemberToGroupAction } from "../actions/group-actions";
import type { CandidateLeader } from "./create-group-dialog";
import type { GroupMembershipRole } from "@/server/db/schema";

interface AddMemberDialogProps {
  groupId: string;
  eligibleCandidates: CandidateLeader[];
  canAdd: boolean;
}

export function AddMemberDialog({
  groupId,
  eligibleCandidates,
  canAdd,
}: AddMemberDialogProps) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [selectedPersonId, setSelectedPersonId] = useState<string | null>(null);
  const [role, setRole] = useState<GroupMembershipRole>("regular_member");
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  if (!canAdd) {
    return null;
  }

  const filteredCandidates = eligibleCandidates.filter((c) => {
    if (!search.trim()) return true;
    const term = search.toLowerCase();
    return (
      c.fullName.toLowerCase().includes(term) ||
      (c.ansarId && c.ansarId.toLowerCase().includes(term)) ||
      (c.badgeNoOriginal && c.badgeNoOriginal.toLowerCase().includes(term)) ||
      (c.phone && c.phone.includes(term))
    );
  });

  const selectedCandidate = eligibleCandidates.find(
    (c) => c.id === selectedPersonId
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedPersonId) {
      setError("অনুগ্রহ করে রোস্টারে যুক্ত করার জন্য একজন ব্যক্তি নির্বাচন করুন।");
      return;
    }

    setError(null);
    startTransition(async () => {
      const result = await addMemberToGroupAction({
        groupId,
        personId: selectedPersonId,
        membershipRole: role,
      });

      if (!result.success) {
        setError(result.error);
        return;
      }

      setOpen(false);
      setSelectedPersonId(null);
      setRole("regular_member");
    });
  };

  return (
    <>
      <Button onClick={() => setOpen(true)} className="gap-2">
        <UserPlus className="h-4 w-4" />
        <span>সদস্য যোগ করুন</span>
      </Button>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-lg max-h-[85vh] flex flex-col">
          <DialogHeader>
            <DialogTitle>রোস্টারে নতুন সদস্য অন্তর্ভুক্তকরণ</DialogTitle>
            <DialogDescription>
              যেসব ব্যক্তি বর্তমানে কোনো সক্রিয় গ্রুপে নেই তাদের মধ্য থেকে সদস্য নির্বাচন করুন।
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSubmit} className="flex-1 flex flex-col gap-4 overflow-hidden">
            {error && (
              <Alert variant="destructive">
                <AlertCircle className="h-4 w-4" />
                <AlertDescription>{error}</AlertDescription>
              </Alert>
            )}

            {/* Role selector */}
            <div className="space-y-1.5">
              <Label>সদস্যপদ ভূমিকা</Label>
              <Select
                value={role}
                onValueChange={(val) =>
                  setRole((val as GroupMembershipRole) ?? "regular_member")
                }
              >
                <SelectTrigger>
                  <SelectValue placeholder="ভূমিকা নির্বাচন করুন" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="regular_member">
                    সাধারণ গ্রুপ সদস্য (রোজগার রোস্টার)
                  </SelectItem>
                  <SelectItem value="assistant_group_leader">
                    সহকারী গ্রুপ লিডার (রোস্টারের ১ম সারি)
                  </SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* Candidate search */}
            <div className="space-y-1.5">
              <Label htmlFor="search-member">ব্যক্তি খুঁজুন</Label>
              <div className="relative">
                <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
                <Input
                  id="search-member"
                  placeholder="নাম, আনসার আইডি বা ব্যাজ দিয়ে খুঁজুন..."
                  className="pl-9"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
              </div>
            </div>

            {/* Candidate list */}
            <div className="flex-1 overflow-y-auto border rounded-md p-2 divide-y max-h-52 min-h-[140px]">
              {filteredCandidates.length === 0 ? (
                <div className="p-4 text-center text-sm text-muted-foreground">
                  কোনো অননুমোদিত বা মুক্ত প্রার্থী পাওয়া যায়নি।
                </div>
              ) : (
                filteredCandidates.map((c) => {
                  const isSelected = selectedPersonId === c.id;
                  return (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => setSelectedPersonId(c.id)}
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
                  <span className="text-muted-foreground">নির্বাচিত সদস্য: </span>
                  <span className="font-semibold text-foreground">
                    {selectedCandidate.fullName}
                  </span>
                  {selectedCandidate.badgeNoOriginal && (
                    <span className="ml-1 font-mono">
                      (ব্যাজ: {selectedCandidate.badgeNoOriginal})
                    </span>
                  )}
                </div>
                <Badge
                  variant={role === "assistant_group_leader" ? "default" : "secondary"}
                >
                  {role === "assistant_group_leader"
                    ? "সহকারী লিডার"
                    : "সাধারণ সদস্য"}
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
              <Button type="submit" disabled={!selectedPersonId || isPending}>
                {isPending ? "যুক্ত হচ্ছে..." : "রোস্টারে যোগ করুন"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}
