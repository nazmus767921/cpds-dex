"use client";

import { useState } from "react";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  DownloadIcon,
  FileDownloadIcon,
  FilePdfIcon,
  SpreadsheetIcon,
  SpinnerIcon,
  ErrorCircleIcon,
  PrinterIcon,
} from "@/lib/icons";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Alert, AlertDescription } from "@/components/ui/alert";
import {
  defaultReportMetadata,
  type ReportExportInput,
} from "@/features/reports/schemas/report-export-schema";
import { useI18n } from "@/lib/i18n";
import { printReportFile } from "@/features/reports/lib/print-report";

interface ExportReportDialogProps {
  initialMetadata?: Partial<ReportExportInput>;
  disabled?: boolean;
}

export function ExportReportDialog({
  initialMetadata,
  disabled = false,
}: ExportReportDialogProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [isExportingPdf, setIsExportingPdf] = useState(false);
  const [isExportingExcel, setIsExportingExcel] = useState(false);
  const [isPrinting, setIsPrinting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const { t, locale } = useI18n();

  const [formData, setFormData] = useState<ReportExportInput & { notes?: string }>({
    reportTitle: initialMetadata?.reportTitle || defaultReportMetadata.reportTitle,
    eventName: initialMetadata?.eventName || defaultReportMetadata.eventName,
    divisionName: initialMetadata?.divisionName || defaultReportMetadata.divisionName,
    reportDate: initialMetadata?.reportDate || defaultReportMetadata.reportDate,
    departmentBadgePrefix: initialMetadata?.departmentBadgePrefix || defaultReportMetadata.departmentBadgePrefix || "১৬/",
    reportFooter:
      initialMetadata?.reportFooter !== undefined
        ? initialMetadata.reportFooter
        : defaultReportMetadata.reportFooter,
    footerOnAllPages:
      initialMetadata?.footerOnAllPages !== undefined
        ? initialMetadata.footerOnAllPages
        : true,
    notes: "",
  });

  const handleDownload = async (format: "pdf" | "xlsx") => {
    setErrorMsg(null);
    if (format === "pdf") setIsExportingPdf(true);
    else setIsExportingExcel(true);

    try {
      const endpoint =
        format === "pdf"
          ? "/api/reports/combined/pdf"
          : "/api/reports/combined/xlsx";

      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formData),
      });

      if (!res.ok) {
        const errorData = await res.json().catch(() => ({}));
        throw new Error(
          errorData.error || `ডাউনলোড ব্যর্থ হয়েছে (${res.status})`
        );
      }

      const blob = await res.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download =
        format === "pdf" ? "combined-report.pdf" : "combined-report.xlsx";
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : "ফাইল ডাউনলোড করতে সমস্যা হয়েছে";
      setErrorMsg(message);
    } finally {
      setIsExportingPdf(false);
      setIsExportingExcel(false);
    }
  };

  const handlePrint = async () => {
    setErrorMsg(null);
    setIsPrinting(true);
    try {
      await printReportFile(
        "/api/reports/combined/pdf",
        formData as unknown as Record<string, unknown>,
        locale === "en" ? "Combined Report PDF" : "সম্মিলিত তালিকা PDF"
      );
    } finally {
      setIsPrinting(false);
    }
  };

  const isBusy = isExportingPdf || isExportingExcel || isPrinting;

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger
        render={
          <Button
            variant="default"
            className="bg-primary hover:bg-primary/90 text-primary-foreground font-semibold flex items-center gap-2"
            disabled={disabled}
          >
            <DownloadIcon className="h-4 w-4" />
            <span>{t.reports.downloadReport}</span>
          </Button>
        }
      />

      <DialogContent className="sm:max-w-[520px]">
        <DialogHeader>
          <DialogTitle className="text-lg font-bold flex items-center gap-2">
            <FileDownloadIcon className="h-5 w-5 text-primary" />
            <span>{t.reports.combinedDownloadTitle}</span>
          </DialogTitle>
          <DialogDescription className="text-xs text-muted-foreground">
            {t.reports.downloadDesc}
          </DialogDescription>
        </DialogHeader>

        {errorMsg && (
          <Alert variant="destructive" className="my-2">
            <ErrorCircleIcon className="h-4 w-4" />
            <AlertDescription className="text-xs">{errorMsg}</AlertDescription>
          </Alert>
        )}

        <div className="grid gap-3.5 py-2">
          <div className="space-y-1.5">
            <Label htmlFor="reportTitle" className="text-xs font-semibold">
              {t.reports.reportTitle}
            </Label>
            <Input
              id="reportTitle"
              value={formData.reportTitle}
              onChange={(e) =>
                setFormData((prev) => ({ ...prev, reportTitle: e.target.value }))
              }
              placeholder={
                locale === "en"
                  ? "e.g. Division Ansar Badge Distribution Roster"
                  : "যেমন: বিভাগীয় আনসার ডিভিশনের ব্যাজ বিতরণের নামীয় তালিকা"
              }
              className="text-sm"
              disabled={isBusy}
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="eventName" className="text-xs font-semibold">
              {t.reports.eventName}
            </Label>
            <Input
              id="eventName"
              value={formData.eventName}
              onChange={(e) =>
                setFormData((prev) => ({ ...prev, eventName: e.target.value }))
              }
              placeholder={locale === "en" ? "Event Name" : "অনুষ্ঠানের নাম"}
              className="text-sm"
              disabled={isBusy}
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="divisionName" className="text-xs font-semibold">
              {t.reports.divisionName}
            </Label>
            <Input
              id="divisionName"
              value={formData.divisionName}
              onChange={(e) =>
                setFormData((prev) => ({
                  ...prev,
                  divisionName: e.target.value,
                }))
              }
              placeholder={locale === "en" ? "Division Name" : "বিভাগের নাম"}
              className="text-sm"
              disabled={isBusy}
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="reportDate" className="text-xs font-semibold">
              {t.reports.reportDate}
            </Label>
            <Input
              id="reportDate"
              value={formData.reportDate}
              onChange={(e) =>
                setFormData((prev) => ({ ...prev, reportDate: e.target.value }))
              }
              placeholder="০১/১১/২০২৬"
              className="text-sm font-mono"
              disabled={isBusy}
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="notes" className="text-xs font-semibold">
              {t.reports.notesLabel}
            </Label>
            <Input
              id="notes"
              value={formData.notes || ""}
              onChange={(e) =>
                setFormData((prev) => ({
                  ...prev,
                  notes: e.target.value,
                }))
              }
              placeholder={t.reports.notesPlaceholder}
              className="text-sm"
              disabled={isBusy}
            />
          </div>
        </div>

        <DialogFooter className="flex items-center justify-end gap-2 mt-2 flex-wrap">
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="flex items-center gap-1.5 text-xs"
            onClick={() => void handlePrint()}
            disabled={isBusy}
          >
            {isPrinting ? (
              <SpinnerIcon className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <PrinterIcon className="h-3.5 w-3.5 text-muted-foreground" />
            )}
            <span>{locale === "en" ? "Print" : "প্রিন্ট"}</span>
          </Button>

          <Button
            type="button"
            variant="outline"
            size="sm"
            className="flex items-center gap-1.5 text-xs"
            onClick={() => handleDownload("xlsx")}
            disabled={isBusy}
          >
            {isExportingExcel ? (
              <SpinnerIcon className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <SpreadsheetIcon className="h-3.5 w-3.5 text-[var(--status-success)]" />
            )}
            <span>{t.reports.exportExcel}</span>
          </Button>

          <Button
            type="button"
            size="sm"
            className="bg-primary hover:bg-primary/90 text-primary-foreground font-semibold flex items-center gap-1.5 text-xs"
            onClick={() => handleDownload("pdf")}
            disabled={isBusy}
          >
            {isExportingPdf ? (
              <SpinnerIcon className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <FilePdfIcon className="h-3.5 w-3.5" />
            )}
            <span>{t.reports.exportPdf}</span>
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
