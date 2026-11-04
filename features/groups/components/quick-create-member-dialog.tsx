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
import { Alert, AlertDescription } from "@/components/ui/alert";
import { toast } from "sonner";
import { AlertCircle, Loader2 } from "lucide-react";
import { formatBangladeshiPhone } from "@/domain/people/phone";
import { quickCreateAndAssignMemberAction } from "@/features/groups/actions/express-checkin-actions";
import { getDuplicateWarningsAction } from "@/features/people/actions/people-actions";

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
  const [motherName, setMotherName] = useState("");
  const [fatherName, setFatherName] = useState("");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Non-blocking duplicate warnings state
  const [warnings, setWarnings] = useState<{
    phone?: boolean;
    codeNo?: boolean;
  }>({});

  const [isPending, startTransition] = useTransition();

  // Keep ansarId in sync whenever dialog opens or initialAnsarId changes
  useEffect(() => {
    if (open) {
      setAnsarId(initialAnsarId || "");
      setErrorMsg(null);
      setWarnings({});
    } else if (initialAnsarId) {
      setAnsarId(initialAnsarId);
    }
  }, [open, initialAnsarId]);

  const handleOpenChange = (newOpen: boolean) => {
    if (newOpen) {
      setAnsarId(initialAnsarId);
      setErrorMsg(null);
      setWarnings({});
    } else {
      setFullName("");
      setCodeNo("");
      setPhone("");
      setMotherName("");
      setFatherName("");
      setErrorMsg(null);
      setWarnings({});
    }
    onOpenChange(newOpen);
  };

  // Live duplicate warning check on blur
  async function triggerWarningCheck() {
    try {
      const res = await getDuplicateWarningsAction({
        phone: phone.trim() || undefined,
        codeNo: codeNo.trim() || undefined,
      });
      setWarnings({
        phone: res.hasDuplicatePhone,
        codeNo: res.hasDuplicateCodeNo,
      });
    } catch {
      // Ignore background warning check failure
    }
  }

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
    <Dialog
      open={open}
      onOpenChange={(nextOpen, eventDetails) => {
        // Prevent accidental closing on outside clicks / backdrop clicks
        if (!nextOpen && (eventDetails as any)?.reason === "outsidePress") {
          return;
        }
        handleOpenChange(nextOpen);
      }}
      disablePointerDismissal={true}
    >
      <DialogContent
        showCloseButton={false}
        className="w-full max-w-md sm:max-w-lg p-0 gap-0 overflow-hidden border border-border bg-card shadow-2xl rounded-xl"
      >
        <DialogHeader className="px-6 py-4 border-b border-border bg-muted/15 text-left shrink-0">
          <DialogTitle className="text-lg font-bold text-foreground font-heading">
            নতুন আনসার সদস্য নিবন্ধন
          </DialogTitle>
          <DialogDescription className="text-xs text-muted-foreground mt-0.5 leading-relaxed">
            আইডিটি ডাটাবেজে পাওয়া যায়নি। প্রয়োজনীয় তথ্য দিয়ে তাৎক্ষণিক নিবন্ধন ও গ্রুপে যুক্ত করুন।
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {errorMsg && (
            <Alert variant="destructive" className="py-2.5">
              <AlertCircle className="h-4 w-4" />
              <AlertDescription className="text-xs sm:text-sm font-medium">
                {errorMsg}
              </AlertDescription>
            </Alert>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            {/* Priority 1: Full Name (Spans full width) */}
            <div className="space-y-1.5 sm:col-span-2">
              <Label htmlFor="qc-fullName" className="text-xs sm:text-sm font-semibold">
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
                className="h-9 text-xs sm:text-sm"
                autoComplete="name"
              />
            </div>

            {/* Priority 2: Ansar ID */}
            <div className="space-y-1.5">
              <Label htmlFor="qc-ansarId" className="text-xs sm:text-sm font-semibold">
                আনসার আইডি নং <span className="text-destructive">*</span>
              </Label>
              <Input
                id="qc-ansarId"
                placeholder="যেমন: ARFD12345"
                value={ansarId}
                onChange={(e) => setAnsarId(e.target.value.toUpperCase())}
                required
                disabled={isPending}
                className="h-9 text-xs sm:text-sm tabular-nums font-mono uppercase"
                autoCapitalize="characters"
                spellCheck={false}
              />
            </div>

            {/* Priority 3: Code No */}
            <div className="space-y-1.5">
              <Label htmlFor="qc-codeNo" className="text-xs sm:text-sm font-semibold">
                কোড নং
              </Label>
              <Input
                id="qc-codeNo"
                placeholder="যেমন: BDDHA01"
                value={codeNo}
                onChange={(e) => setCodeNo(e.target.value.toUpperCase())}
                onBlur={triggerWarningCheck}
                disabled={isPending}
                className="h-9 text-xs sm:text-sm font-mono uppercase tabular-nums"
                autoCapitalize="characters"
                spellCheck={false}
              />
              {warnings.codeNo && (
                <p
                  className="text-xs text-amber-600 dark:text-amber-400 flex items-center gap-1 leading-snug"
                  aria-live="polite"
                >
                  <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                  <span>এই কোড নম্বরে ইতিমধ্যে অন্য সদস্য বিদ্যমান।</span>
                </p>
              )}
            </div>

            {/* Priority 4: Mobile Number */}
            <div className="space-y-1.5 sm:col-span-2">
              <Label htmlFor="qc-phone" className="text-xs sm:text-sm font-semibold">
                মোবাইল নম্বর
              </Label>
              <Input
                id="qc-phone"
                type="tel"
                inputMode="tel"
                placeholder="যেমন: 01794-799 114"
                value={phone}
                onChange={(e) => setPhone(formatBangladeshiPhone(e.target.value))}
                onBlur={triggerWarningCheck}
                disabled={isPending}
                className="h-9 text-xs sm:text-sm tabular-nums"
                autoComplete="tel"
              />
              {warnings.phone && (
                <p
                  className="text-xs text-amber-600 dark:text-amber-400 flex items-center gap-1 leading-snug"
                  aria-live="polite"
                >
                  <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                  <span>এই মোবাইল নম্বরে ইতিমধ্যে অন্য সদস্য বিদ্যমান।</span>
                </p>
              )}
            </div>

            {/* Priority 5: Mother's Name (Before Father's Name) */}
            <div className="space-y-1.5">
              <Label htmlFor="qc-motherName" className="text-xs sm:text-sm font-semibold">
                মাতার নাম
              </Label>
              <Input
                id="qc-motherName"
                placeholder="মাতার নাম লিখুন"
                value={motherName}
                onChange={(e) => setMotherName(e.target.value)}
                disabled={isPending}
                className="h-9 text-xs sm:text-sm"
              />
            </div>

            {/* Priority 6: Father's Name */}
            <div className="space-y-1.5">
              <Label htmlFor="qc-fatherName" className="text-xs sm:text-sm font-semibold">
                পিতার নাম
              </Label>
              <Input
                id="qc-fatherName"
                placeholder="পিতার নাম লিখুন"
                value={fatherName}
                onChange={(e) => setFatherName(e.target.value)}
                disabled={isPending}
                className="h-9 text-xs sm:text-sm"
              />
            </div>
          </div>

          <DialogFooter className="gap-2 sm:gap-2 pt-4 border-t border-border">
            <Button
              type="button"
              variant="outline"
              onClick={() => handleOpenChange(false)}
              disabled={isPending}
              className="h-9 text-xs sm:text-sm min-w-20"
            >
              বাতিল
            </Button>
            <Button
              type="submit"
              disabled={isPending || !fullName.trim() || !ansarId.trim()}
              className="h-9 text-xs sm:text-sm min-w-36 bg-primary text-primary-foreground hover:bg-primary/90"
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
