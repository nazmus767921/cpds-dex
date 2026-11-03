"use client";

import { useState } from "react";
import {
  Download,
  ChevronDown,
  FileDown,
  FileSpreadsheet,
  Eye,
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
import type { GroupReportRow } from "@/domain/reports/types";

interface GroupDownloadMenuProps {
  groupId: string;
  exportSlug: string;
  previewRows?: GroupReportRow[];
  onSelectPreview?: () => void;
}

export function GroupDownloadMenu({
  groupId,
  exportSlug,
  onSelectPreview,
}: GroupDownloadMenuProps) {
  const [isDownloading, setIsDownloading] = useState(false);

  const handleDownload = async (format: "pdf" | "xlsx") => {
    setIsDownloading(true);
    try {
      await downloadReportFile(
        `/api/reports/groups/${groupId}/${format}`,
        defaultReportMetadata,
        `${exportSlug}.${format}`,
        format === "pdf" ? "PDF" : "Excel"
      );
    } finally {
      setIsDownloading(false);
    }
  };

  return (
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
            onClick={() => handleDownload("pdf")}
            disabled={isDownloading}
            className="cursor-pointer gap-2"
          >
            <FileDown className="h-4 w-4 text-red-500" />
            <span>PDF ডাউনলোড</span>
          </DropdownMenuItem>
          <DropdownMenuItem
            onClick={() => handleDownload("xlsx")}
            disabled={isDownloading}
            className="cursor-pointer gap-2"
          >
            <FileSpreadsheet className="h-4 w-4 text-emerald-600" />
            <span>Excel ডাউনলোড</span>
          </DropdownMenuItem>
          {onSelectPreview && (
            <>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                onClick={onSelectPreview}
                className="cursor-pointer gap-2"
              >
                <Eye className="h-4 w-4 text-blue-500" />
                <span>রিপোর্ট প্রিভিউ দেখুন</span>
              </DropdownMenuItem>
            </>
          )}
        </DropdownMenuGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
