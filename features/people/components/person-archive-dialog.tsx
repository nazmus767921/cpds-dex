"use client";

import { useState } from "react";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { archivePersonAction, restorePersonAction } from "../actions/people-actions";
import { useI18n } from "@/lib/i18n";
import type { PersonItem } from "./person-details-dialog";

interface PersonArchiveDialogProps {
  person: PersonItem | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess: () => void;
}

export function PersonArchiveDialog({
  person,
  open,
  onOpenChange,
  onSuccess,
}: PersonArchiveDialogProps) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { t, locale } = useI18n();

  if (!person) return null;

  const isArchived = person.status === "archived";

  async function handleConfirm() {
    if (!person) return;
    const targetId = person.id;
    const targetName = person.fullName;
    setLoading(true);
    setError(null);
    try {
      if (isArchived) {
        await restorePersonAction(targetId);
        toast.success(
          locale === "en"
            ? `${targetName} restored to active list`
            : `${targetName}-কে সক্রিয় তালিকায় ফেরানো হয়েছে`
        );
      } else {
        await archivePersonAction(targetId);
        toast.success(
          locale === "en"
            ? `${targetName} archived`
            : `${targetName}-কে আর্কাইভ করা হয়েছে`,
          {
            action: {
              label: locale === "en" ? "Undo" : "পূর্বাবস্থা",
              onClick: async () => {
                await restorePersonAction(targetId);
                onSuccess();
                toast.success(
                  locale === "en"
                    ? `${targetName} restored`
                    : `${targetName}-কে পুনরায় সক্রিয় করা হয়েছে`
                );
              },
            },
          }
        );
      }
      onSuccess();
      onOpenChange(false);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setLoading(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="text-lg font-bold text-foreground">
            {isArchived
              ? locale === "en"
                ? `Restore ${person.fullName}`
                : `${person.fullName}-কে সক্রিয় করুন`
              : locale === "en"
                ? `Archive ${person.fullName}`
                : `${person.fullName}-কে আর্কাইভ করুন`}
          </DialogTitle>
          <DialogDescription className="text-sm text-muted-foreground leading-relaxed">
            {isArchived
              ? locale === "en"
                ? `"${person.fullName}" will return to the active personnel directory.`
                : `"${person.fullName}" পুনরায় সক্রিয় আনসার তালিকায় ফিরে আসবেন।`
              : locale === "en"
                ? `"${person.fullName}" will be moved out of the active directory and current group. Historical audit logs and reports remain intact.`
                : `"${person.fullName}" সক্রিয় তালিকা ও বর্তমান গ্রুপ থেকে সরে যাবেন। অতীতের অডিট লগ এবং সংরক্ষিত রিপোর্ট অপরিবর্তিত থাকবে।`}
          </DialogDescription>
        </DialogHeader>

        {error && (
          <Alert variant="destructive">
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}

        <DialogFooter className="gap-2 sm:gap-2">
          <Button
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={loading}
          >
            {t.personForm.cancel}
          </Button>
          <Button
            variant={isArchived ? "default" : "destructive"}
            onClick={handleConfirm}
            disabled={loading}
          >
            {loading
              ? locale === "en"
                ? "Processing…"
                : "প্রক্রিয়াধীন…"
              : isArchived
                ? locale === "en"
                  ? "Restore Record"
                  : "সক্রিয় করুন"
                : locale === "en"
                  ? "Archive Record"
                  : "আর্কাইভ করুন"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
