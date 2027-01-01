"use client";

import { useEffect, useRef, useState, useCallback } from "react";
import { toast } from "sonner";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { DownloadIcon, PrinterIcon } from "@/lib/icons";
import { useI18n } from "@/lib/i18n";
import {
  subscribePrintPreview,
  type PrintPreviewPayload,
} from "../lib/print-report";
import { isPrintShortcutEvent } from "../hooks/use-print-shortcut";

export function ReportPrintPreviewDialog() {
  const { locale } = useI18n();
  const isEn = locale === "en";

  const [preview, setPreview] = useState<PrintPreviewPayload | null>(null);
  const iframeRef = useRef<HTMLIFrameElement | null>(null);

  const revokeUrl = useCallback((url: string | undefined) => {
    if (!url) return;
    try {
      window.URL.revokeObjectURL(url);
    } catch {
      // ignore cleanup errors
    }
  }, []);

  useEffect(() => {
    return subscribePrintPreview((nextPayload) => {
      setPreview((prev) => {
        if (prev?.blobUrl) {
          revokeUrl(prev.blobUrl);
        }
        return nextPayload;
      });
    });
  }, [revokeUrl]);

  useEffect(() => {
    return () => {
      setPreview((prev) => {
        if (prev?.blobUrl) {
          revokeUrl(prev.blobUrl);
        }
        return null;
      });
    };
  }, [revokeUrl]);

  const handleOpenChange = (open: boolean) => {
    if (!open) {
      setPreview((prev) => {
        if (prev?.blobUrl) {
          revokeUrl(prev.blobUrl);
        }
        return null;
      });
    }
  };

  const handleTriggerPrint = useCallback(() => {
    if (!preview) return;
    try {
      const frameWindow = iframeRef.current?.contentWindow;
      if (frameWindow) {
        frameWindow.focus();
        frameWindow.print();
        return;
      }
    } catch {
      // fall through to new-tab fallback
    }

    window.open(preview.blobUrl, "_blank");
    toast.success(
      isEn
        ? "Opened PDF in a new tab for printing"
        : "প্রিন্ট করতে নতুন ট্যাবে PDF খোলা হয়েছে"
    );
  }, [preview, isEn]);

  const handleDownloadPdf = useCallback(() => {
    if (!preview) return;
    const a = document.createElement("a");
    a.href = preview.blobUrl;
    a.download = preview.filename || "report.pdf";
    document.body.appendChild(a);
    a.click();
    a.remove();
    toast.success(
      isEn ? "PDF download started" : "PDF ডাউনলোড সম্পন্ন হয়েছে"
    );
  }, [preview, isEn]);

  // Allow Ctrl+P / Cmd+P inside the open preview dialog to immediately trigger printing
  useEffect(() => {
    if (!preview) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (!isPrintShortcutEvent(event)) return;
      event.preventDefault();
      handleTriggerPrint();
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [preview, handleTriggerPrint]);

  return (
    <Dialog open={preview !== null} onOpenChange={handleOpenChange}>
      <DialogContent className="sm:max-w-5xl w-[95vw] h-[90vh] flex flex-col p-0 gap-0 overflow-hidden bg-background border-border">
        <DialogHeader className="px-4 py-3 pr-12 border-b border-border bg-card flex-row items-center justify-between gap-3 space-y-0 shrink-0">
          <div className="min-w-0 space-y-0.5">
            <DialogTitle className="text-sm sm:text-base font-semibold text-foreground flex items-center gap-2 truncate">
              <PrinterIcon className="size-4 text-primary shrink-0" aria-hidden="true" />
              <span className="truncate">
                {preview?.title || (isEn ? "Print Preview" : "প্রিন্ট প্রিভিউ")}
              </span>
            </DialogTitle>
            <DialogDescription className="text-xs text-muted-foreground truncate">
              {isEn
                ? "A4 Print Preview — Verify pages, then click Print or press Ctrl+P"
                : "A4 প্রিন্ট প্রিভিউ — পৃষ্ঠা যাচাই করে প্রিন্ট বাটনে ক্লিক করুন বা Ctrl+P চাপুন"}
            </DialogDescription>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleDownloadPdf}
              className="gap-1.5"
            >
              <DownloadIcon className="size-3.5 text-muted-foreground" aria-hidden="true" />
              <span className="hidden sm:inline">
                {isEn ? "Save PDF" : "PDF সংরক্ষণ"}
              </span>
            </Button>

            <Button
              type="button"
              size="sm"
              onClick={handleTriggerPrint}
              className="gap-1.5 font-semibold"
            >
              <PrinterIcon className="size-3.5" aria-hidden="true" />
              <span>{isEn ? "Print" : "প্রিন্ট করুন"}</span>
            </Button>
          </div>
        </DialogHeader>

        <div className="flex-1 min-h-0 bg-muted/40">
          {preview && (
            <iframe
              ref={iframeRef}
              src={preview.blobUrl}
              title={preview.title || (isEn ? "PDF Print Preview" : "PDF প্রিন্ট প্রিভিউ")}
              className="w-full h-full border-0 bg-white"
            />
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
