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
  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent className="max-w-md">
        <AlertDialogHeader>
          <div className="flex items-center gap-2.5 text-amber-600 dark:text-amber-500">
            <AlertTriangle className="h-5 w-5 shrink-0" />
            <AlertDialogTitle className="text-base sm:text-lg font-bold">
              ব্যাজ নম্বর অনুপস্থিত রয়েছে
            </AlertDialogTitle>
          </div>
          <AlertDialogDescription className="text-xs sm:text-sm text-muted-foreground pt-1.5 leading-relaxed">
            এই গ্রুপের <strong className="text-foreground font-mono font-bold">{enToBnDigits(missingCount)}</strong> জন সদস্যের ব্যাজ নম্বর এখনও পূরণ করা হয়নি।
            <br className="mb-1" />
            খালি ব্যাজ রেখেই কি প্রতিবেদন (PDF/Excel) তৈরি বা প্রিন্ট করতে চান?
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter className="gap-2 sm:gap-0 pt-2">
          <AlertDialogCancel className="h-9 text-xs sm:text-sm">
            ফিরে যান ও ব্যাজ পূরণ করুন
          </AlertDialogCancel>
          <AlertDialogAction
            onClick={onConfirm}
            className="h-9 text-xs sm:text-sm bg-amber-600 hover:bg-amber-700 text-white"
          >
            হ্যাঁ, ডাউনলোড করুন
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
