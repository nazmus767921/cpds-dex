"use client";

import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogCancel,
  AlertDialogAction,
} from "@/components/ui/alert-dialog";
import { AlertTriangle } from "lucide-react";
import { enToBnDigits } from "@/domain/reports/badge-type-mapper";
import { useI18n } from "@/lib/i18n";

export interface MissingBadgeExportConfirmDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  missingCount: number;
  onConfirm: () => void;
}

export function MissingBadgeExportConfirmDialog({
  open,
  onOpenChange,
  missingCount,
  onConfirm,
}: MissingBadgeExportConfirmDialogProps) {
  const { t, locale } = useI18n();

  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent className="max-w-md">
        <AlertDialogHeader>
          <div className="flex items-center gap-2.5 text-amber-600 dark:text-amber-500">
            <AlertTriangle className="h-5 w-5 shrink-0" />
            <AlertDialogTitle className="text-base sm:text-lg font-bold">
              {t.reports.missingBadgeDialogTitle}
            </AlertDialogTitle>
          </div>
          <AlertDialogDescription className="text-xs sm:text-sm text-muted-foreground pt-1.5 leading-relaxed">
            {locale === "en" ? (
              <>
                There are <strong className="text-foreground font-mono font-bold">{enToBnDigits(missingCount)}</strong> members in this group without assigned badges.
                <br className="mb-1" />
                Do you want to proceed with export/print leaving badges empty?
              </>
            ) : (
              <>
                {t.reports.missingBadgeDialogDesc1} <strong className="text-foreground font-mono font-bold">{enToBnDigits(missingCount)}</strong> {t.reports.missingBadgeDialogDesc2}
              </>
            )}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter className="gap-2 sm:gap-2 pt-2">
          <AlertDialogCancel className="h-9 text-xs sm:text-sm">
            {t.reports.missingBadgeCancel}
          </AlertDialogCancel>
          <AlertDialogAction
            onClick={onConfirm}
            className="h-9 text-xs sm:text-sm bg-amber-600 hover:bg-amber-700 text-white"
          >
            {t.reports.missingBadgeConfirm}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
