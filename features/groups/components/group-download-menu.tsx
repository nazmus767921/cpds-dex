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
import type { GroupReportRow } from "@/domain/reports/types";
import { toast } from "sonner";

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
    const toastId = toast.loading(
      format === "pdf" ? "PDF তৈরি হচ্ছে..." : "Excel ফাইল তৈরি হচ্ছে..."
    );

    try {
      const res = await fetch(`/api/reports/groups/${groupId}/${format}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(defaultReportMetadata),
      });

      if (!res.ok) {
        const errorData = await res.json().catch(() => ({}));
        throw new Error(
          errorData.error || `ডাউনলোড ব্যর্থ হয়েছে (${res.status})`
        );
      }

      const blob = await res.blob();
      let downloadFilename = `${exportSlug}.${format}`;
      const contentDisposition = res.headers.get("content-disposition");
      if (contentDisposition) {
        const utf8Match = contentDisposition.match(
          /filename\*=UTF-8''([^;]+)/i
        );
        if (utf8Match && utf8Match[1]) {
          try {
            downloadFilename = decodeURIComponent(utf8Match[1]);
          } catch {
            // fallback
          }
        } else {
          const match = contentDisposition.match(/filename="([^"]+)"/i);
          if (match && match[1]) {
            downloadFilename = match[1];
          }
        }
      }

      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = downloadFilename;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);

      toast.success(
        format === "pdf"
          ? "PDF ডাউনলোড সম্পন্ন হয়েছে"
          : "Excel ডাউনলোড সম্পন্ন হয়েছে",
        { id: toastId }
      );
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : "ফাইল ডাউনলোড করতে সমস্যা হয়েছে";
      toast.error(message, { id: toastId });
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
