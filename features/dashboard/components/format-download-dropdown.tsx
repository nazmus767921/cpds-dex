"use client";

import { useState } from "react";
import { FileDown, FileSpreadsheet, FileText, ChevronDown, Loader2 } from "lucide-react";
import { useI18n } from "@/lib/i18n";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { downloadReportFile } from "@/features/reports/lib/download-report";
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

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <Button
            variant="outline"
            size="sm"
            disabled={isDownloading}
            className="h-8 gap-1.5 text-xs sm:text-sm font-medium active:scale-[0.96] transition-transform"
            aria-label={isEn ? "Download Format options" : "ফরম্যাট ডাউনলোড অপশন"}
          >
            {isDownloading ? (
              <Loader2 className="size-3.5 text-primary animate-spin" aria-hidden="true" />
            ) : (
              <FileDown className="size-3.5 text-primary" aria-hidden="true" />
            )}
            <span>{isEn ? "Download Format" : "ফরম্যাট ডাউনলোড"}</span>
            <ChevronDown className="size-3.5 opacity-60" aria-hidden="true" />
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
            <FileText className="size-4 text-rose-600 dark:text-rose-400" aria-hidden="true" />
            <span>{isEn ? "PDF Format" : "PDF ফরম্যাট"}</span>
          </DropdownMenuItem>
          <DropdownMenuItem
            onClick={() => handleDownload("xlsx")}
            disabled={isDownloading}
            className="cursor-pointer gap-2"
          >
            <FileSpreadsheet className="size-4 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
            <span>{isEn ? "Excel Format" : "Excel ফরম্যাট"}</span>
          </DropdownMenuItem>
        </DropdownMenuGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
