"use client";

import { useState, useTransition } from "react";
import { Edit3, AlertCircle } from "lucide-react";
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
import { updateGroupExportSlugAction } from "../actions/group-actions";

interface EditSlugDialogProps {
  groupId: string;
  currentSlug: string;
  currentOverride: string | null;
  canEdit: boolean;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  trigger?: React.ReactNode | null;
}

export function EditSlugDialog({
  groupId,
  currentSlug,
  currentOverride,
  canEdit,
  open: controlledOpen,
  onOpenChange: setControlledOpen,
  trigger,
}: EditSlugDialogProps) {
  const [internalOpen, setInternalOpen] = useState(false);
  const [overrideValue, setOverrideValue] = useState(currentOverride ?? "");
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const isControlled = controlledOpen !== undefined;
  const isOpen = isControlled ? controlledOpen : internalOpen;

  const handleOpenChange = (newOpen: boolean) => {
    if (newOpen) {
      setOverrideValue(currentOverride ?? "");
      setError(null);
    }
    if (isControlled) {
      setControlledOpen?.(newOpen);
    } else {
      setInternalOpen(newOpen);
    }
  };

  if (!canEdit) {
    return null;
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    startTransition(async () => {
      const result = await updateGroupExportSlugAction({
        groupId,
        exportSlugOverride: overrideValue.trim() || null,
      });

      if (!result.success) {
        setError(result.error);
        return;
      }

      handleOpenChange(false);
    });
  };

  return (
    <>
      {trigger !== undefined ? (
        trigger
      ) : (
        <Button
          variant="ghost"
          size="sm"
          onClick={() => handleOpenChange(true)}
          className="h-7 px-2 text-xs text-muted-foreground hover:text-foreground"
        >
          <Edit3 className="h-3.5 w-3.5 mr-1" />
          ফাইলের নাম পরিবর্তন
        </Button>
      )}

      <Dialog open={isOpen} onOpenChange={handleOpenChange}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>রিপোর্ট ফাইলের নাম পরিবর্তন</DialogTitle>
            <DialogDescription>
              রিপোর্টে ব্যবহৃত এক্সেল শিট বা ফাইলের নাম কাস্টমাইজ করুন।
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSubmit} className="space-y-4">
            {error && (
              <Alert variant="destructive">
                <AlertCircle className="h-4 w-4" />
                <AlertDescription>{error}</AlertDescription>
              </Alert>
            )}

            <div className="space-y-1.5">
              <Label htmlFor="slug-input">ফাইলের নাম</Label>
              <Input
                id="slug-input"
                value={overrideValue}
                onChange={(e) => setOverrideValue(e.target.value)}
                placeholder="যেমন: platoon_1 (খালি রাখলে স্বয়ংক্রিয় নাম ব্যবহৃত হবে)"
              />
              <p className="text-xs text-muted-foreground">
                বর্তমান সক্রিয় মান:{" "}
                <code className="font-mono bg-muted px-1.5 py-0.5 rounded">
                  {currentSlug}
                </code>
              </p>
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => handleOpenChange(false)}
                disabled={isPending}
              >
                বাতিল
              </Button>
              <Button type="submit" disabled={isPending}>
                {isPending ? "সংরক্ষণ হচ্ছে..." : "সংরক্ষণ করুন"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}
