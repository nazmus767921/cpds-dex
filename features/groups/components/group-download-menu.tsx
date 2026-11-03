"use client";

import { useState } from "react";
import {
  Download,
  ChevronDown,
  FileDown,
  FileSpreadsheet,
  Printer,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { defaultReportMetadata } from "@/features/reports/schemas/report-export-schema";
import { downloadReportFile } from "@/features/reports/lib/download-report";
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
  const [isDownloading, setIsDownloading] = useState(false);
  const [pendingAction, setPendingAction] = useState<"pdf" | "xlsx" | "print" | null>(null);
  const [confirmOpen, setConfirmOpen] = useState(false);

  const missingBadgeCount = previewRows.filter(
    (r) => !r.badgeNo || !r.badgeNo.trim()
  ).length;

  const executeAction = async (action: "pdf" | "xlsx" | "print") => {
    if (action === "print") {
      window.print();
      return;
    }

    setIsDownloading(true);
    try {
      await downloadReportFile(
        `/api/reports/groups/${groupId}/${action}`,
        defaultReportMetadata,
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
              <Download className="h-4 w-4 text-primary" />
              <span>ডাউনলোড</span>
              <ChevronDown className="h-3.5 w-3.5 opacity-60" />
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
              <FileDown className="h-4 w-4 text-red-500" />
              <span>PDF ডাউনলোড</span>
            </DropdownMenuItem>
            <DropdownMenuItem
              onClick={() => handleActionClick("xlsx")}
              disabled={isDownloading}
              className="cursor-pointer gap-2"
            >
              <FileSpreadsheet className="h-4 w-4 text-emerald-600" />
              <span>Excel ডাউনলোড</span>
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              onClick={() => handleActionClick("print")}
              className="cursor-pointer gap-2"
            >
              <Printer className="h-4 w-4 text-sky-500" />
              <span>প্রিন্ট করুন</span>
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
