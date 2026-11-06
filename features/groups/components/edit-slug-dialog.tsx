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
import { useI18n } from "@/lib/i18n";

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
  const { t } = useI18n();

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
          {t.groupDetails.changeSlug}
        </Button>
      )}

      <Dialog open={isOpen} onOpenChange={handleOpenChange}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>{t.groupDetails.editSlugTitle}</DialogTitle>
            <DialogDescription>
              {t.groupDetails.editSlugDesc}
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
              <Label htmlFor="slug-input">{t.groupDetails.editSlugLabel}</Label>
              <Input
                id="slug-input"
                value={overrideValue}
                onChange={(e) => setOverrideValue(e.target.value)}
                placeholder={t.groupDetails.editSlugPlaceholder}
              />
              <p className="text-xs text-muted-foreground">
                {t.groupDetails.editSlugActiveValue}{" "}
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
                {t.groupDetails.cancel}
              </Button>
              <Button type="submit" disabled={isPending}>
                {isPending ? t.groupDetails.saving : t.groupDetails.save}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}
