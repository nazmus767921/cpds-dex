"use client";

import { useState, useTransition } from "react";
import { ArrowRightLeft, AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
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
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { transferMemberAction } from "../actions/group-actions";
import type { GroupListItem } from "../services/group-service";

interface TransferMemberDialogProps {
  currentGroupId: string;
  personId: string;
  personName: string;
  allGroups: GroupListItem[];
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function TransferMemberDialog({
  currentGroupId,
  personId,
  personName,
  allGroups,
  open,
  onOpenChange,
}: TransferMemberDialogProps) {
  const [targetGroupId, setTargetGroupId] = useState<string>("");
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const destinationGroups = allGroups.filter((g) => g.id !== currentGroupId);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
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

      onOpenChange(false);
      setTargetGroupId("");
    });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <ArrowRightLeft className="h-5 w-5 text-primary" />
            <span>সদস্য অন্য গ্রুপে স্থানান্তর</span>
          </DialogTitle>
          <DialogDescription>
            <span className="font-semibold text-foreground">{personName}</span> কে
            বর্তমান গ্রুপ থেকে অন্য একটি সক্রিয় গ্রুপে স্থানান্তর করুন।
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          {error && (
            <Alert variant="destructive">
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}

          <div className="space-y-2">
            <Label htmlFor="target-group-select">গন্তব্য গ্রুপ নির্বাচন করুন</Label>
            {destinationGroups.length === 0 ? (
              <p className="text-xs text-muted-foreground">
                স্থানান্তরের জন্য অন্য কোনো সক্রিয় গ্রুপ পাওয়া যায়নি।
              </p>
            ) : (
              <Select value={targetGroupId} onValueChange={(val) => setTargetGroupId(val ?? "")}>
                <SelectTrigger id="target-group-select">
                  <SelectValue placeholder="গ্রুপ নির্বাচন করুন..." />
                </SelectTrigger>
                <SelectContent>
                  {destinationGroups.map((g) => (
                    <SelectItem key={g.id} value={g.id}>
                      {g.leader.fullName} (লিডার ব্যাজ: {g.leader.badgeNoOriginal ?? "—"}) — {g.memberCount} সদস্য
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={isPending}
            >
              বাতিল
            </Button>
            <Button
              type="submit"
              disabled={!targetGroupId || isPending || destinationGroups.length === 0}
            >
              {isPending ? "স্থানান্তর হচ্ছে..." : "স্থানান্তর নিশ্চিত করুন"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
