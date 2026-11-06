"use client";

import { useState } from "react";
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

  if (!person) return null;

  const isArchived = person.status === "archived";
  const { t, locale } = useI18n();

  async function handleConfirm() {
    if (!person) return;
    setLoading(true);
    setError(null);
    try {
      if (isArchived) {
        await restorePersonAction(person.id);
      } else {
        await archivePersonAction(person.id);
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
            {isArchived ? (locale === "en" ? "Confirm Record Restoration" : "রেকর্ড পুনর্বহাল নিশ্চিত করুন") : (locale === "en" ? "Confirm Record Archive" : "রেকর্ড আর্কাইভ নিশ্চিত করুন")}
          </DialogTitle>
          <DialogDescription className="text-sm text-muted-foreground">
            {isArchived
              ? (locale === "en" ? `Are you sure you want to restore "${person.fullName}" to active status?` : `আপনি কি নিশ্চিত যে "${person.fullName}"-এর রেকর্ড পুনরায় সক্রিয় করতে চান?`)
              : (locale === "en" ? `Are you sure you want to archive "${person.fullName}"? Historical audit logs and generated reports will remain intact.` : `আপনি কি নিশ্চিত যে "${person.fullName}"-এর রেকর্ড আর্কাইভ করতে চান? আর্কাইভ করা হলেও অতীতের অডিট এবং রিপোর্ট সংক্রান্ত তথ্য অপরিবর্তিত থাকবে।`)}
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
            {loading ? (locale === "en" ? "Processing..." : "প্রক্রিয়াধীন...") : isArchived ? (locale === "en" ? "Restore" : "সক্রিয় করুন") : (locale === "en" ? "Archive" : "আর্কাইভ করুন")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
