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
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { GroupReportPreviewTable } from "@/features/reports/components/group-report-preview-table";
import { defaultReportMetadata } from "@/features/reports/schemas/report-export-schema";
import { downloadReportFile } from "@/features/reports/lib/download-report";
import type { GroupReportRow } from "@/domain/reports/types";

interface GroupDownloadMenuProps {
  groupId: string;
  exportSlug: string;
  previewRows: GroupReportRow[];
}

export function GroupDownloadMenu({
  groupId,
  exportSlug,
  previewRows,
}: GroupDownloadMenuProps) {
  const [previewOpen, setPreviewOpen] = useState(false);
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
            <DropdownMenuSeparator />
            <DropdownMenuItem
              onClick={() => setPreviewOpen(true)}
              className="cursor-pointer gap-2"
            >
              <Eye className="h-4 w-4 text-blue-500" />
              <span>রিপোর্ট প্রিভিউ</span>
            </DropdownMenuItem>
          </DropdownMenuGroup>
        </DropdownMenuContent>
      </DropdownMenu>

      <Sheet open={previewOpen} onOpenChange={setPreviewOpen}>
        <SheetContent side="right" className="sm:max-w-3xl w-full overflow-y-auto">
          <SheetHeader>
            <SheetTitle>গ্রুপ রিপোর্ট প্রিভিউ ({exportSlug})</SheetTitle>
            <SheetDescription>
              রিপোর্টে মুদ্রিতব্য সদস্য তালিকা (গ্রুপের লিডার ব্যতীত সহকারী ও সকল
              সদস্য)।
            </SheetDescription>
          </SheetHeader>
          <div className="mt-4">
            <GroupReportPreviewTable rows={previewRows} />
          </div>
        </SheetContent>
      </Sheet>
    </>
  );
}
