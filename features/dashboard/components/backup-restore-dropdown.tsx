"use client";

import { useState, useRef, useTransition } from "react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Alert, AlertDescription } from "@/components/ui/alert";
import {
  DatabaseBackup,
  Download,
  Upload,
  ChevronDown,
  RefreshCw,
  AlertTriangle,
} from "lucide-react";
import { useI18n } from "@/lib/i18n/context";
import { enToBnDigits } from "@/domain/reports/badge-type-mapper";
import { restoreDatabaseBackupAction } from "@/features/settings/actions/system-settings-actions";
import { toast } from "sonner";

const MAX_BACKUP_SIZE_BYTES = 100 * 1024 * 1024; // 100 MB

interface BackupRestoreDropdownProps {
  canManageSettings?: boolean;
}

export function BackupRestoreDropdown({
  canManageSettings = true,
}: BackupRestoreDropdownProps) {
  const { locale, t } = useI18n();
  const isEn = locale === "en";

  const [restoreDialogOpen, setRestoreDialogOpen] = useState(false);
  const [pendingBackupFile, setPendingBackupFile] = useState<{
    name: string;
    content: string;
  } | null>(null);
  const [isRestoring, startRestoreTransition] = useTransition();

  const fileInputRef = useRef<HTMLInputElement>(null);

  if (!canManageSettings) {
    return null;
  }

  const handleSelectBackupFile = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    if (file.size > MAX_BACKUP_SIZE_BYTES) {
      toast.error(
        isEn
          ? "Backup file exceeds maximum allowed size (100 MB)."
          : "ব্যাকআপ ফাইলের আকার সর্বোচ্চ সীমার (১০০ মেগাবাইট) চেয়ে বেশি।"
      );
      return;
    }

    try {
      const content = await file.text();
      setPendingBackupFile({ name: file.name, content });
      setRestoreDialogOpen(true);
    } catch {
      toast.error(
        isEn ? "Failed to read backup file." : "ব্যাকআপ ফাইলটি পড়া যায়নি"
      );
    }
  };

  const handleConfirmRestore = () => {
    if (!pendingBackupFile) return;

    startRestoreTransition(async () => {
      try {
        const res = await restoreDatabaseBackupAction(pendingBackupFile.content);
        if (res.success) {
          const successMsg = isEn
            ? `Backup restored successfully: ${enToBnDigits(
                res.data.restoredPeople
              )} personnel and ${enToBnDigits(res.data.restoredGroups)} groups loaded.`
            : `ব্যাকআপ পুনরুদ্ধার সম্পন্ন: ${enToBnDigits(
                res.data.restoredPeople
              )} জন আনসার ও ${enToBnDigits(
                res.data.restoredGroups
              )}টি গ্রুপ লোড হয়েছে`;

          try {
            sessionStorage.setItem(
              "cpds_settings_flash_toast",
              JSON.stringify({ type: "success", message: successMsg })
            );
          } catch {
            // fallback
          }

          setRestoreDialogOpen(false);
          setPendingBackupFile(null);
          window.location.reload();
        } else {
          toast.error(res.error);
        }
      } catch (err) {
        toast.error(
          isEn
            ? err instanceof Error
              ? err.message
              : "Failed to restore backup."
            : err instanceof Error
            ? err.message
            : "ব্যাকআপ পুনরুদ্ধার করতে ব্যর্থ হয়েছে"
        );
      }
    });
  };

  return (
    <>
      <input
        ref={fileInputRef}
        type="file"
        accept=".json,.cpds-backup.json"
        className="hidden"
        onChange={handleSelectBackupFile}
        aria-hidden="true"
        tabIndex={-1}
      />

      <DropdownMenu>
        <DropdownMenuTrigger
          render={
            <Button
              size="sm"
              variant="outline"
              className="gap-1.5 h-8 text-xs sm:text-sm font-medium active:scale-[0.96] transition-transform"
              aria-label={
                isEn
                  ? "Backup and Restore options"
                  : "ব্যাকআপ ও রিস্টোর অপশন"
              }
            >
              <DatabaseBackup className="size-3.5 text-primary" aria-hidden="true" />
              <span>{isEn ? "Backup & Restore" : "ব্যাকআপ ও রিস্টোর"}</span>
              <ChevronDown className="size-3.5 opacity-60" aria-hidden="true" />
            </Button>
          }
        />
        <DropdownMenuContent align="end" className="w-52">
          <DropdownMenuGroup>
            <DropdownMenuItem
              render={<a href="/api/backup/export" download />}
              className="cursor-pointer gap-2"
            >
              <Download className="size-4 text-primary" aria-hidden="true" />
              <span>{isEn ? "Save Backup File" : "ব্যাকআপ সংরক্ষণ"}</span>
            </DropdownMenuItem>
            <DropdownMenuItem
              onClick={() => fileInputRef.current?.click()}
              className="cursor-pointer gap-2"
            >
              <Upload className="size-4 text-amber-600 dark:text-amber-400" aria-hidden="true" />
              <span>{isEn ? "Restore Backup..." : "ব্যাকআপ পুনরুদ্ধার..."}</span>
            </DropdownMenuItem>
          </DropdownMenuGroup>
        </DropdownMenuContent>
      </DropdownMenu>

      <Dialog open={restoreDialogOpen} onOpenChange={setRestoreDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-foreground font-heading">
              <AlertTriangle className="size-5 text-amber-500" aria-hidden="true" />
              <span>{t.settings.restoreBackupTitle}</span>
            </DialogTitle>
            <DialogDescription className="text-xs leading-relaxed pt-1">
              {isEn ? (
                <>
                  Loading data from selected backup file (
                  <span className="font-mono">{pendingBackupFile?.name}</span>)
                  will replace all current data.
                </>
              ) : (
                <>
                  নির্বাচিত ব্যাকআপ ফাইল (
                  <span className="font-mono">{pendingBackupFile?.name}</span>)
                  থেকে তথ্য লোড করলে বর্তমান তথ্য প্রতিস্থাপিত হবে।
                </>
              )}
            </DialogDescription>
          </DialogHeader>

          <Alert variant="destructive" className="py-2.5">
            <AlertDescription className="text-xs leading-relaxed">
              {isEn ? (
                <>
                  An automatic backup of current data will first be saved to{" "}
                  <code className="font-mono">Documents/CPDS Backups</code>.
                </>
              ) : (
                <>
                  বর্তমান তথ্যের একটি স্বয়ংক্রিয় ব্যাকআপ আগে{" "}
                  <code className="font-mono">Documents/CPDS Backups</code>{" "}
                  ফোল্ডারে সংরক্ষিত হবে।
                </>
              )}
            </AlertDescription>
          </Alert>

          <DialogFooter className="gap-2 sm:gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => {
                setRestoreDialogOpen(false);
                setPendingBackupFile(null);
              }}
              disabled={isRestoring}
            >
              {t.common.cancel}
            </Button>
            <Button
              type="button"
              size="sm"
              onClick={handleConfirmRestore}
              disabled={isRestoring}
              className="gap-1.5 active:scale-[0.96] transition-transform"
            >
              {isRestoring && (
                <RefreshCw className="size-3.5 animate-spin" aria-hidden="true" />
              )}
              <span>{t.settings.restoreBackupConfirmBtn}</span>
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
