"use client";

import { useState } from "react";
import {
  Download,
  FileDown,
  FileSpreadsheet,
  Archive,
  Loader2,
  AlertCircle,
  BookmarkCheck,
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
import { createManualReportSnapshotAction } from "../actions/snapshot-actions";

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
  const [isSavingSnapshot, setIsSavingSnapshot] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [formData, setFormData] = useState<ReportExportInput & { notes?: string }>({
    eventName: initialMetadata?.eventName || defaultReportMetadata.eventName,
    divisionName: initialMetadata?.divisionName || defaultReportMetadata.divisionName,
    locationName: initialMetadata?.locationName || defaultReportMetadata.locationName,
    reportDate: initialMetadata?.reportDate || defaultReportMetadata.reportDate,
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
          errorData.error || `রপ্তানি ব্যর্থ হয়েছে (Status: ${res.status})`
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
        err instanceof Error ? err.message : "ফাইল ডাউনলোড করতে সমস্যা হয়েছে";
      setErrorMsg(message);
    } finally {
      setLoadingType(null);
    }
  };

  const handleSaveSnapshotOnly = async () => {
    setErrorMsg(null);
    setIsSavingSnapshot(true);
    try {
      const res = await createManualReportSnapshotAction({
        reportType: mode === "single" ? "group_single" : "group_all",
        groupId: mode === "single" ? groupId : undefined,
        eventName: formData.eventName,
        divisionName: formData.divisionName,
        locationName: formData.locationName,
        reportDate: formData.reportDate,
        notes: formData.notes,
      });

      if (!res.success) {
        throw new Error(res.error);
      }

      setIsOpen(false);
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : "স্ন্যাপশট সংরক্ষণে সমস্যা হয়েছে";
      setErrorMsg(message);
    } finally {
      setIsSavingSnapshot(false);
    }
  };

  const isSingle = mode === "single";
  const isBusy = loadingType !== null || isSavingSnapshot;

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
            <span>{isSingle ? "গ্রুপ রিপোর্ট রপ্তানি" : "সকল গ্রুপ রিপোর্ট রপ্তানি (Bulk)"}</span>
          </Button>
        }
      />

      <DialogContent className="sm:max-w-[540px]">
        <DialogHeader>
          <DialogTitle className="text-lg font-bold flex items-center gap-2">
            <FileDown className="h-5 w-5 text-primary" />
            <span>
              {isSingle
                ? `একক গ্রুপ রিপোর্ট রপ্তানি (${exportSlug})`
                : "সকল গ্রুপ সমন্বিত রিপোর্ট রপ্তানি"}
            </span>
          </DialogTitle>
          <DialogDescription className="text-xs text-muted-foreground">
            {isSingle
              ? "এই গ্রুপের রোস্টার পিডিএফ অথবা এক্সেল হিসেবে ডাউনলোড করুন। ডাউনলোডের সাথে সাথেই অপরিবর্তনীয় স্ন্যাপশট সংরক্ষিত হবে।"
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
            <Label htmlFor="eventName" className="text-xs font-semibold">
              অনুষ্ঠানের নাম
            </Label>
            <Input
              id="eventName"
              value={formData.eventName}
              onChange={(e) => setFormData((prev) => ({ ...prev, eventName: e.target.value }))}
              placeholder="বার্ষিক ওরস মোবারক ২০২৬"
              className="text-sm"
              disabled={isBusy}
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="divisionName" className="text-xs font-semibold">
              বিভাগ
            </Label>
            <Input
              id="divisionName"
              value={formData.divisionName}
              onChange={(e) => setFormData((prev) => ({ ...prev, divisionName: e.target.value }))}
              placeholder="শৃঙ্খলা ও আনসার বিভাগ"
              className="text-sm"
              disabled={isBusy}
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="locationName" className="text-xs font-semibold">
                স্থান / সেকশন
              </Label>
              <Input
                id="locationName"
                value={formData.locationName}
                onChange={(e) => setFormData((prev) => ({ ...prev, locationName: e.target.value }))}
                placeholder="চন্দ্রপাড়া, সদরপুর, ফরিদপুর"
                className="text-sm"
                disabled={isBusy}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="reportDate" className="text-xs font-semibold">
                তারিখ (বাংলায়)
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
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="notes" className="text-xs font-semibold">
              সংস্করণ নোট / শিরোনাম (ঐচ্ছিক)
            </Label>
            <Input
              id="notes"
              value={formData.notes || ""}
              onChange={(e) => setFormData((prev) => ({ ...prev, notes: e.target.value }))}
              placeholder="উদাঃ ফিল্ড কপি ১"
              className="text-sm"
              disabled={isBusy}
            />
          </div>
        </div>

        <DialogFooter className="flex flex-col-reverse sm:flex-row gap-2 sm:justify-between items-stretch sm:items-center pt-2">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="text-xs text-muted-foreground hover:text-foreground gap-1.5"
            onClick={handleSaveSnapshotOnly}
            disabled={isBusy}
            title="ডাউনলোড ছাড়া কেবল ইতিহাসে স্ন্যাপশট সংরক্ষণ করুন"
          >
            {isSavingSnapshot ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <BookmarkCheck className="h-3.5 w-3.5" />
            )}
            <span>কেবল স্ন্যাপশট সংরক্ষণ</span>
          </Button>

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
                <span>এক্সেল (.xlsx)</span>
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
                <span>পিডিএফ (.pdf)</span>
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
                <span>এক্সেল (ট্যাব)</span>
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
                <span>পিডিএফ বুক</span>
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
                <span>জিপ (.zip)</span>
              </Button>
            </div>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
