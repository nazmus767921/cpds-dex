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
            {isArchived ? "রেকর্ড পুনর্বহাল নিশ্চিত করুন" : "রেকর্ড আর্কাইভ নিশ্চিত করুন"}
          </DialogTitle>
          <DialogDescription className="text-sm text-muted-foreground">
            {isArchived
              ? `আপনি কি নিশ্চিত যে "${person.fullName}"-এর রেকর্ড পুনরায় সক্রিয় করতে চান?`
              : `আপনি কি নিশ্চিত যে "${person.fullName}"-এর রেকর্ড আর্কাইভ করতে চান? আর্কাইভ করা হলেও অতীতের অডিট এবং রিপোর্ট সংক্রান্ত তথ্য অপরিবর্তিত থাকবে।`}
          </DialogDescription>
        </DialogHeader>

        {error && (
          <Alert variant="destructive">
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}

        <DialogFooter className="gap-2 sm:gap-0">
          <Button
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={loading}
          >
            বাতিল
          </Button>
          <Button
            variant={isArchived ? "default" : "destructive"}
            onClick={handleConfirm}
            disabled={loading}
          >
            {loading ? "প্রক্রিয়াধীন..." : isArchived ? "সক্রিয় করুন" : "আর্কাইভ করুন"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
