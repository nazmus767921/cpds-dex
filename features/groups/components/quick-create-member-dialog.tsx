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
import {
  formatAlphanumericCode,
  normalizeAlphanumericCodeOrNull,
} from "@/domain/people/code-formatter";
import { quickCreateAndAssignMemberAction } from "@/features/groups/actions/express-checkin-actions";
import { getDuplicateWarningsAction } from "@/features/people/actions/people-actions";
import { useI18n } from "@/lib/i18n";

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
    ansarId?: boolean;
  }>({});

  const [isPending, startTransition] = useTransition();
  const { t, locale } = useI18n();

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
        ansarId: ansarId.trim() || undefined,
      });
      setWarnings({
        ansarId: res.hasDuplicateAnsarId,
      });
    } catch {
      // Ignore background warning check failure
    }
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!fullName.trim()) {
      setErrorMsg("আনসারের নাম আবশ্যক।");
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
        ansarId: formatAlphanumericCode(ansarId),
        codeNo: normalizeAlphanumericCodeOrNull(codeNo),
        phone: phone.trim() || null,
        fatherName: fatherName.trim() || null,
        motherName: motherName.trim() || null,
      });

      if (res.success) {
        toast.success(`${res.data.fullName} সফলভাবে তৈরি ও গ্রুপে অন্তর্ভুক্ত হয়েছেন`);
        onSuccess?.(res.data);
        handleOpenChange(false);
      } else {
        setErrorMsg(res.error || "আনসার সংরক্ষণ করতে ব্যর্থ হয়েছে।");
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
        className="w-full max-w-md sm:max-w-lg p-0 gap-0 overflow-hidden border border-border bg-card shadow-2xl rounded-lg sm:rounded-xl"
      >
        <DialogHeader className="px-6 py-4 border-b border-border bg-muted/15 text-left shrink-0">
          <DialogTitle className="text-lg font-bold text-foreground font-heading">
            {t.groupDetails.quickRegisterTitle}
          </DialogTitle>
          <DialogDescription className="text-xs text-muted-foreground mt-0.5 leading-relaxed">
            {t.groupDetails.quickRegisterDesc}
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
                {t.personForm.nameLabel} <span className="text-destructive">*</span>
              </Label>
              <Input
                id="qc-fullName"
                placeholder={t.personForm.namePlaceholder}
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                required
                autoFocus
                disabled={isPending}
                className="h-9 text-base sm:text-sm"
                autoComplete="name"
              />
            </div>

            {/* Priority 2: Ansar ID */}
            <div className="space-y-1.5">
              <Label htmlFor="qc-ansarId" className="text-xs sm:text-sm font-semibold">
                {t.personForm.ansarIdLabel} <span className="text-destructive">*</span>
              </Label>
              <Input
                id="qc-ansarId"
                placeholder={t.personForm.ansarIdPlaceholder}
                value={ansarId}
                onChange={(e) => setAnsarId(formatAlphanumericCode(e.target.value))}
                onBlur={triggerWarningCheck}
                required
                disabled={isPending}
                className="h-9 text-base sm:text-sm tabular-nums font-sans uppercase"
                autoCapitalize="characters"
                spellCheck={false}
              />
              {warnings.ansarId && (
                <p
                  className="text-xs text-destructive flex items-center gap-1 leading-relaxed mt-1"
                  aria-live="polite"
                >
                  <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                  <span>এই আনসার আইডিটি ইতিমধ্যে নিবন্ধিত রয়েছে।</span>
                </p>
              )}
            </div>

            {/* Priority 3: Code No */}
            <div className="space-y-1.5">
              <Label htmlFor="qc-codeNo" className="text-xs sm:text-sm font-semibold">
                {t.personForm.codeNoLabel}
              </Label>
              <Input
                id="qc-codeNo"
                placeholder={t.personForm.codeNoPlaceholder}
                value={codeNo}
                onChange={(e) => setCodeNo(formatAlphanumericCode(e.target.value))}
                disabled={isPending}
                className="h-9 text-base sm:text-sm font-sans uppercase tabular-nums"
                autoCapitalize="characters"
                spellCheck={false}
              />
            </div>

            {/* Priority 4: Mobile Number */}
            <div className="space-y-1.5 sm:col-span-2">
              <Label htmlFor="qc-phone" className="text-xs sm:text-sm font-semibold">
                {t.personForm.phoneLabel}
              </Label>
              <Input
                id="qc-phone"
                type="tel"
                inputMode="tel"
                placeholder={t.personForm.phonePlaceholder}
                value={phone}
                onChange={(e) => setPhone(formatBangladeshiPhone(e.target.value))}
                disabled={isPending}
                className="h-9 text-base sm:text-sm tabular-nums"
                autoComplete="tel"
              />
            </div>

            {/* Priority 5: Mother's Name (Before Father's Name) */}
            <div className="space-y-1.5">
              <Label htmlFor="qc-motherName" className="text-xs sm:text-sm font-semibold">
                {t.personForm.motherNameLabel}
              </Label>
              <Input
                id="qc-motherName"
                placeholder={t.personForm.motherNamePlaceholder}
                value={motherName}
                onChange={(e) => setMotherName(e.target.value)}
                disabled={isPending}
                className="h-9 text-base sm:text-sm"
              />
            </div>

            {/* Priority 6: Father's Name */}
            <div className="space-y-1.5">
              <Label htmlFor="qc-fatherName" className="text-xs sm:text-sm font-semibold">
                {t.personForm.fatherNameLabel}
              </Label>
              <Input
                id="qc-fatherName"
                placeholder={t.personForm.fatherNamePlaceholder}
                value={fatherName}
                onChange={(e) => setFatherName(e.target.value)}
                disabled={isPending}
                className="h-9 text-base sm:text-sm"
              />
            </div>
          </div>

          <DialogFooter className="gap-2 sm:gap-2 pt-4 border-t border-border">
            <Button
              type="button"
              variant="outline"
              onClick={() => handleOpenChange(false)}
              disabled={isPending}
              className="h-9 text-xs sm:text-sm min-w-20 active:scale-[0.96] transition-transform"
            >
              {t.personForm.cancel}
            </Button>
            <Button
              type="submit"
              disabled={isPending || !fullName.trim() || !ansarId.trim()}
              className="h-9 text-xs sm:text-sm min-w-36 bg-primary text-primary-foreground hover:bg-primary/90 active:scale-[0.96] transition-transform"
            >
              {isPending ? (
                <>
                  <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />
                  {t.groupDetails.saving}
                </>
              ) : (
                t.groupDetails.quickRegisterSubmit
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
