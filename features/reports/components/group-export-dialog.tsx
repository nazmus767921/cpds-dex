"use client";

import { useState } from "react";
import {
  Download,
  FileDown,
  FileSpreadsheet,
  Archive,
  Loader2,
  AlertCircle,
} from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Alert, AlertDescription } from "@/components/ui/alert";
import {
  defaultReportMetadata,
  type ReportExportInput,
} from "@/features/reports/schemas/report-export-schema";
import { useI18n } from "@/lib/i18n";

interface GroupExportDialogProps {
  mode: "single" | "all";
  groupId?: string;
  exportSlug?: string;
  initialMetadata?: Partial<ReportExportInput>;
  disabled?: boolean;
}

export function GroupExportDialog({
  mode,
  groupId,
  exportSlug = "group",
  initialMetadata,
  disabled = false,
}: GroupExportDialogProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [loadingType, setLoadingType] = useState<string | null>(null);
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

  const handleDownload = async (actionType: "single-pdf" | "single-xlsx" | "all-xlsx" | "all-pdf" | "all-zip") => {
    setErrorMsg(null);
    setLoadingType(actionType);

    try {
      let endpoint = "";
      let defaultFilename = "";

      if (actionType === "single-pdf") {
        endpoint = `/api/reports/groups/${groupId}/pdf`;
        defaultFilename = `${exportSlug}.pdf`;
      } else if (actionType === "single-xlsx") {
        endpoint = `/api/reports/groups/${groupId}/xlsx`;
        defaultFilename = `${exportSlug}.xlsx`;
      } else if (actionType === "all-xlsx") {
        endpoint = "/api/reports/groups/all/xlsx";
        defaultFilename = "all-groups-roster.xlsx";
      } else if (actionType === "all-pdf") {
        endpoint = "/api/reports/groups/all/pdf";
        defaultFilename = "all-groups-roster.pdf";
      } else if (actionType === "all-zip") {
        endpoint = "/api/reports/groups/all/zip";
        defaultFilename = "all-groups-pdf.zip";
      }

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
      let downloadFilename = defaultFilename;
      const contentDisposition = res.headers.get("content-disposition");
      if (contentDisposition) {
        const utf8Match = contentDisposition.match(/filename\*=UTF-8''([^;]+)/i);
        if (utf8Match && utf8Match[1]) {
          try {
            downloadFilename = decodeURIComponent(utf8Match[1]);
          } catch {
            // fallback to defaultFilename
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
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : "ফাইল ডাউনলোড করতে সমস্যা হয়েছে";
      setErrorMsg(message);
    } finally {
      setLoadingType(null);
    }
  };

  const isSingle = mode === "single";
  const isBusy = loadingType !== null;

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger
        render={
          <Button
            variant={isSingle ? "outline" : "default"}
            className={
              isSingle
                ? "flex items-center gap-2 border-primary/30 text-primary hover:bg-primary/5"
                : "flex items-center gap-2 bg-primary hover:bg-primary/90 text-primary-foreground font-semibold shadow-xs"
            }
            disabled={disabled}
          >
            <Download className="h-4 w-4" />
            <span>{isSingle ? t.reports.groupDownloadTitle : t.reports.allGroupsDownloadTitle}</span>
          </Button>
        }
      />

      <DialogContent className="sm:max-w-[540px]">
        <DialogHeader>
          <DialogTitle className="text-lg font-bold flex items-center gap-2">
            <FileDown className="h-5 w-5 text-primary" />
            <span>
              {isSingle
                ? `${t.reports.singleGroupExportTitle} (${exportSlug})`
                : t.reports.allGroupsExportTitle}
            </span>
          </DialogTitle>
          <DialogDescription className="text-xs text-muted-foreground">
            {isSingle
              ? locale === "en"
                ? "Download this group's personnel roster as PDF or Excel. An archived copy is automatically saved to the system upon download."
                : "এই গ্রুপের আনসার তালিকা পিডিএফ অথবা এক্সেল হিসেবে ডাউনলোড করুন। ডাউনলোডের সাথে সাথে একটি সংরক্ষিত কপি সিস্টেমে জমা থাকবে।"
              : locale === "en"
              ? "Download all active groups as a consolidated Excel file, merged PDF book, or ZIP archive."
              : "সকল সক্রিয় গ্রুপের সমন্বিত এক্সেল, একত্রিত পিডিএফ বুক, অথবা জিপ ফাইল হিসেবে ডাউনলোড করুন।"}
          </DialogDescription>
        </DialogHeader>

        {errorMsg && (
          <Alert variant="destructive" className="my-2">
            <AlertCircle className="h-4 w-4" />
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
              onChange={(e) => setFormData((prev) => ({ ...prev, reportTitle: e.target.value }))}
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
              onChange={(e) => setFormData((prev) => ({ ...prev, eventName: e.target.value }))}
              placeholder={locale === "en" ? "Annual Oras Mubarak 2026" : "বার্ষিক ওরস মোবারক ২০২৬"}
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
              onChange={(e) => setFormData((prev) => ({ ...prev, divisionName: e.target.value }))}
              placeholder={locale === "en" ? "Discipline and Ansar Division" : "শৃঙ্খলা ও আনসার বিভাগ"}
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
              onChange={(e) => setFormData((prev) => ({ ...prev, reportDate: e.target.value }))}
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
              onChange={(e) => setFormData((prev) => ({ ...prev, notes: e.target.value }))}
              placeholder={locale === "en" ? "e.g. Field Copy 1" : "উদাঃ ফিল্ড কপি ১"}
              className="text-sm"
              disabled={isBusy}
            />
          </div>
        </div>

        <DialogFooter className="flex items-center justify-end gap-2 pt-2">
          {isSingle ? (
            <div className="flex items-center gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="flex items-center justify-center gap-1.5 border-emerald-600/30 text-emerald-800 hover:bg-emerald-500/10 text-xs"
                onClick={() => handleDownload("single-xlsx")}
                disabled={isBusy}
              >
                {loadingType === "single-xlsx" ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <FileSpreadsheet className="h-3.5 w-3.5 text-emerald-600" />
                )}
                <span>{t.reports.exportExcel}</span>
              </Button>
              <Button
                type="button"
                size="sm"
                className="flex items-center justify-center gap-1.5 bg-primary hover:bg-primary/90 text-primary-foreground text-xs"
                onClick={() => handleDownload("single-pdf")}
                disabled={isBusy}
              >
                {loadingType === "single-pdf" ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <FileDown className="h-3.5 w-3.5" />
                )}
                <span>{t.reports.exportPdf}</span>
              </Button>
            </div>
          ) : (
            <div className="flex items-center gap-2 flex-wrap">
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="flex items-center justify-center gap-1.5 border-emerald-600/30 text-emerald-800 hover:bg-emerald-500/10 text-xs"
                onClick={() => handleDownload("all-xlsx")}
                disabled={isBusy}
              >
                {loadingType === "all-xlsx" ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <FileSpreadsheet className="h-3.5 w-3.5 text-emerald-600" />
                )}
                <span>Excel</span>
              </Button>

              <Button
                type="button"
                variant="outline"
                size="sm"
                className="flex items-center justify-center gap-1.5 text-xs"
                onClick={() => handleDownload("all-pdf")}
                disabled={isBusy}
              >
                {loadingType === "all-pdf" ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <FileDown className="h-3.5 w-3.5 text-rose-600" />
                )}
                <span>{locale === "en" ? "PDF Book" : "PDF বুক"}</span>
              </Button>

              <Button
                type="button"
                size="sm"
                className="flex items-center justify-center gap-1.5 bg-primary hover:bg-primary/90 text-primary-foreground text-xs"
                onClick={() => handleDownload("all-zip")}
                disabled={isBusy}
              >
                {loadingType === "all-zip" ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Archive className="h-3.5 w-3.5" />
                )}
                <span>ZIP</span>
              </Button>
            </div>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
