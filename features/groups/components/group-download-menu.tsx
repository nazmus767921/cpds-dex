"use client";

import { useState } from "react";
import { useI18n } from "@/lib/i18n";

import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  DownloadIcon,
  ChevronDownIcon,
  FilePdfIcon,
  SpreadsheetIcon,
  PrinterIcon,
} from "@/lib/icons";
import { defaultReportMetadata } from "@/features/reports/schemas/report-export-schema";
import { downloadReportFile } from "@/features/reports/lib/download-report";
import { printReportFile } from "@/features/reports/lib/print-report";
import { usePrintShortcut } from "@/features/reports/hooks/use-print-shortcut";
import { MissingBadgeExportConfirmDialog } from "@/features/reports/components/missing-badge-export-confirm-dialog";
import type { GroupReportRow } from "@/domain/reports/types";

interface GroupDownloadMenuProps {
  groupId: string;
  exportSlug: string;
  previewRows?: GroupReportRow[];
}

export function GroupDownloadMenu({
  groupId,
  exportSlug,
  previewRows = [],
}: GroupDownloadMenuProps) {
  const { t } = useI18n();
  const [isDownloading, setIsDownloading] = useState(false);
  const [pendingAction, setPendingAction] = useState<"pdf" | "xlsx" | "print" | null>(null);
  const [confirmOpen, setConfirmOpen] = useState(false);

  const missingBadgeCount = previewRows.filter(
    (r) => !r.badgeNo || !r.badgeNo.trim()
  ).length;

  const executeAction = async (action: "pdf" | "xlsx" | "print") => {
    setIsDownloading(true);
    try {
      if (action === "print") {
        await printReportFile(
          `/api/reports/groups/${groupId}/pdf`,
          {},
          "PDF"
        );
        return;
      }

      await downloadReportFile(
        `/api/reports/groups/${groupId}/${action}`,
        {},
        `${exportSlug}.${action}`,
        action === "pdf" ? "PDF" : "Excel"
      );
    } finally {
      setIsDownloading(false);
    }
  };

  const handleActionClick = (action: "pdf" | "xlsx" | "print") => {
    if (missingBadgeCount > 0) {
      setPendingAction(action);
      setConfirmOpen(true);
    } else {
      executeAction(action);
    }
  };

  usePrintShortcut(
    () => {
      handleActionClick("print");
    },
    { enabled: !isDownloading && !confirmOpen }
  );

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger
          render={
            <Button
              variant="outline"
              size="sm"
              disabled={isDownloading}
              className="gap-1.5 font-medium text-xs sm:text-sm h-9"
            >
              <DownloadIcon className="h-4 w-4 text-primary" />
              <span>{t.common.download}</span>
              <ChevronDownIcon className="h-3.5 w-3.5 opacity-60" />
            </Button>
          }
        />
        <DropdownMenuContent align="end" className="w-48">
          <DropdownMenuGroup>
            <DropdownMenuItem
              onClick={() => handleActionClick("pdf")}
              disabled={isDownloading}
              className="cursor-pointer gap-2"
            >
              <FilePdfIcon className="h-4 w-4 text-[var(--status-danger)]" />
              <span>{t.reports.exportPdf}</span>
            </DropdownMenuItem>
            <DropdownMenuItem
              onClick={() => handleActionClick("xlsx")}
              disabled={isDownloading}
              className="cursor-pointer gap-2"
            >
              <SpreadsheetIcon className="h-4 w-4 text-[var(--status-success)]" />
              <span>{t.reports.exportExcel}</span>
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              onClick={() => handleActionClick("print")}
              disabled={isDownloading}
              className="cursor-pointer gap-2"
            >
              <PrinterIcon className="h-4 w-4 text-muted-foreground" />
              <span>{t.reports.printPreview}</span>
            </DropdownMenuItem>
          </DropdownMenuGroup>
        </DropdownMenuContent>
      </DropdownMenu>

      <MissingBadgeExportConfirmDialog
        open={confirmOpen}
        onOpenChange={setConfirmOpen}
        missingCount={missingBadgeCount}
        onConfirm={() => {
          if (pendingAction) {
            executeAction(pendingAction);
            setPendingAction(null);
          }
        }}
      />
    </>
  );
}
