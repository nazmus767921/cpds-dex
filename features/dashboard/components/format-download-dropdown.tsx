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
  FileDownloadIcon,
  SpreadsheetIcon,
  FilePdfIcon,
  ChevronDownIcon,
  SpinnerIcon,
  PrinterIcon,
} from "@/lib/icons";
import { downloadReportFile } from "@/features/reports/lib/download-report";
import { printReportFile } from "@/features/reports/lib/print-report";
import { getBlankFormatFilename } from "@/features/reports/services/blank-format-service";

interface FormatDownloadDropdownProps {
  eventName?: string;
  divisionName?: string;
  reportDate?: string;
}

export function FormatDownloadDropdown({
  eventName,
  divisionName,
  reportDate,
}: FormatDownloadDropdownProps) {
  const { locale } = useI18n();
  const isEn = locale === "en";
  const [isDownloading, setIsDownloading] = useState(false);

  const handleDownload = async (format: "pdf" | "xlsx") => {
    setIsDownloading(true);
    const label =
      format === "pdf"
        ? isEn
          ? "PDF Format"
          : "PDF ফরম্যাট"
        : isEn
        ? "Excel Format"
        : "Excel ফরম্যাট";

    const fallbackFilename = getBlankFormatFilename(eventName, format);

    try {
      await downloadReportFile(
        `/api/reports/format/${format}`,
        { eventName, divisionName, reportDate },
        fallbackFilename,
        label
      );
    } finally {
      setIsDownloading(false);
    }
  };

  const handlePrint = async () => {
    setIsDownloading(true);
    const label = isEn ? "PDF Format" : "PDF ফরম্যাট";
    try {
      await printReportFile(
        "/api/reports/format/pdf",
        { eventName, divisionName, reportDate },
        label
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
            aria-label={isEn ? "Download Format options" : "ফরম্যাট ডাউনলোড অপশন"}
          >
            {isDownloading ? (
              <SpinnerIcon className="size-3.5 animate-spin" aria-hidden="true" />
            ) : (
              <FileDownloadIcon className="size-3.5 text-muted-foreground" aria-hidden="true" />
            )}
            <span>{isEn ? "Download Format" : "ফরম্যাট ডাউনলোড"}</span>
            <ChevronDownIcon className="size-3.5 opacity-60" aria-hidden="true" />
          </Button>
        }
      />
      <DropdownMenuContent align="end" className="w-44">
        <DropdownMenuGroup>
          <DropdownMenuItem
            onClick={() => handleDownload("pdf")}
            disabled={isDownloading}
            className="cursor-pointer gap-2"
          >
            <FilePdfIcon className="size-4 text-[var(--status-danger)]" aria-hidden="true" />
            <span>{isEn ? "PDF Format" : "PDF ফরম্যাট"}</span>
          </DropdownMenuItem>
          <DropdownMenuItem
            onClick={() => handleDownload("xlsx")}
            disabled={isDownloading}
            className="cursor-pointer gap-2"
          >
            <SpreadsheetIcon className="size-4 text-[var(--status-success)]" aria-hidden="true" />
            <span>{isEn ? "Excel Format" : "Excel ফরম্যাট"}</span>
          </DropdownMenuItem>
        </DropdownMenuGroup>
        <DropdownMenuSeparator />
        <DropdownMenuGroup>
          <DropdownMenuItem
            onClick={() => void handlePrint()}
            disabled={isDownloading}
            className="cursor-pointer gap-2"
          >
            <PrinterIcon className="size-4 text-muted-foreground" aria-hidden="true" />
            <span>{isEn ? "Print Format" : "ফরম্যাট প্রিন্ট"}</span>
          </DropdownMenuItem>
        </DropdownMenuGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
