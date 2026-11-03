"use client";

import { useState, useEffect, useTransition } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { Loader2, UserPlus } from "lucide-react";
import { quickCreateAndAssignMemberAction } from "@/features/groups/actions/express-checkin-actions";

export interface QuickCreateMemberDialogProps {
  groupId: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  initialAnsarId?: string;
  onSuccess?: (person: { id: string; fullName: string; ansarId: string }) => void;
}

export function QuickCreateMemberDialog({
  groupId,
  open,
  onOpenChange,
  initialAnsarId = "",
  onSuccess,
}: QuickCreateMemberDialogProps) {
  const [fullName, setFullName] = useState("");
  const [ansarId, setAnsarId] = useState(initialAnsarId);
  const [codeNo, setCodeNo] = useState("");
  const [phone, setPhone] = useState("");
  const [fatherName, setFatherName] = useState("");
  const [motherName, setMotherName] = useState("");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [isPending, startTransition] = useTransition();

  // Keep ansarId in sync whenever dialog opens or initialAnsarId changes
  useEffect(() => {
    if (open) {
      setAnsarId(initialAnsarId || "");
      setErrorMsg(null);
    } else if (initialAnsarId) {
      setAnsarId(initialAnsarId);
    }
  }, [open, initialAnsarId]);

  const handleOpenChange = (newOpen: boolean) => {
    if (newOpen) {
      setAnsarId(initialAnsarId);
      setErrorMsg(null);
    } else {
      setFullName("");
      setCodeNo("");
      setPhone("");
      setFatherName("");
      setMotherName("");
      setErrorMsg(null);
    }
    onOpenChange(newOpen);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!fullName.trim()) {
      setErrorMsg("সদস্যের নাম আবশ্যক।");
      return;
    }
    if (!ansarId.trim()) {
      setErrorMsg("আনসার আইডি আবশ্যক।");
      return;
    }

    setErrorMsg(null);

    startTransition(async () => {
      const res = await quickCreateAndAssignMemberAction({
        groupId,
        fullName: fullName.trim(),
        ansarId: ansarId.trim().toUpperCase(),
        codeNo: codeNo.trim() || null,
        phone: phone.trim() || null,
        fatherName: fatherName.trim() || null,
        motherName: motherName.trim() || null,
      });

      if (res.success) {
        toast.success(`${res.data.fullName} সফলভাবে তৈরি ও গ্রুপে অন্তর্ভুক্ত হয়েছেন`);
        onSuccess?.(res.data);
        handleOpenChange(false);
      } else {
        setErrorMsg(res.error || "সদস্য সংরক্ষণ করতে ব্যর্থ হয়েছে।");
      }
    });
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="max-w-md sm:max-w-lg">
        <DialogHeader>
          <div className="flex items-center gap-2">
            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-primary/10 text-primary">
              <UserPlus className="h-5 w-5" />
            </div>
            <div>
              <DialogTitle className="text-lg font-semibold">নতুন আনসার সদস্য নিবন্ধন</DialogTitle>
              <DialogDescription className="text-xs sm:text-sm text-muted-foreground mt-0.5">
                আইডিটি ডাটাবেজে পাওয়া যায়নি। প্রয়োজনীয় তথ্য দিয়ে তাৎক্ষণিক নিবন্ধন ও গ্রুপে যুক্ত করুন।
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4 py-2">
          {errorMsg && (
            <div className="rounded-md bg-destructive/10 p-3 text-xs sm:text-sm text-destructive border border-destructive/20 font-medium leading-relaxed">
              {errorMsg}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            {/* Full Name */}
            <div className="space-y-1.5 sm:col-span-2">
              <Label htmlFor="qc-fullName" className="text-xs font-semibold">
                পূর্ণ নাম <span className="text-destructive">*</span>
              </Label>
              <Input
                id="qc-fullName"
                placeholder="যেমন: মোঃ সাকিব হোসেন"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                required
                autoFocus
                disabled={isPending}
                className="h-9 text-sm"
              />
            </div>

            {/* Ansar ID */}
            <div className="space-y-1.5">
              <Label htmlFor="qc-ansarId" className="text-xs font-semibold">
                আনসার আইডি নং <span className="text-destructive">*</span>
              </Label>
              <Input
                id="qc-ansarId"
                placeholder="যেমন: ARFD12345"
                value={ansarId}
                onChange={(e) => setAnsarId(e.target.value.toUpperCase())}
                required
                disabled={isPending}
                className="h-9 text-sm tabular-nums font-mono"
              />
            </div>

            {/* Card / Code No */}
            <div className="space-y-1.5">
              <Label htmlFor="qc-codeNo" className="text-xs font-semibold">
                কার্ড নং / কোড নং
              </Label>
              <Input
                id="qc-codeNo"
                placeholder="যেমন: BDDHA01"
                value={codeNo}
                onChange={(e) => setCodeNo(e.target.value)}
                disabled={isPending}
                className="h-9 text-sm font-mono"
              />
            </div>

            {/* Phone */}
            <div className="space-y-1.5 sm:col-span-2">
              <Label htmlFor="qc-phone" className="text-xs font-semibold">
                মোবাইল নম্বর
              </Label>
              <Input
                id="qc-phone"
                placeholder="যেমন: 01712-345678"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                disabled={isPending}
                className="h-9 text-sm tabular-nums"
              />
            </div>

            {/* Father's Name */}
            <div className="space-y-1.5">
              <Label htmlFor="qc-fatherName" className="text-xs font-semibold">
                পিতার নাম
              </Label>
              <Input
                id="qc-fatherName"
                placeholder="পিতার নাম"
                value={fatherName}
                onChange={(e) => setFatherName(e.target.value)}
                disabled={isPending}
                className="h-9 text-sm"
              />
            </div>

            {/* Mother's Name */}
            <div className="space-y-1.5">
              <Label htmlFor="qc-motherName" className="text-xs font-semibold">
                মাতার নাম
              </Label>
              <Input
                id="qc-motherName"
                placeholder="মাতার নাম"
                value={motherName}
                onChange={(e) => setMotherName(e.target.value)}
                disabled={isPending}
                className="h-9 text-sm"
              />
            </div>
          </div>

          <DialogFooter className="gap-2 sm:gap-0 pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => handleOpenChange(false)}
              disabled={isPending}
              className="h-9 text-xs sm:text-sm"
            >
              বাতিল
            </Button>
            <Button
              type="submit"
              disabled={isPending || !fullName.trim() || !ansarId.trim()}
              className="h-9 text-xs sm:text-sm"
            >
              {isPending ? (
                <>
                  <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />
                  সংরক্ষণ হচ্ছে...
                </>
              ) : (
                "নিবন্ধন ও গ্রুপে যুক্ত করুন"
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
