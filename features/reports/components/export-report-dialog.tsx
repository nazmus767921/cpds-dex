"use client";

import { useState } from "react";
import {
  Download,
  FileDown,
  FileSpreadsheet,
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
  const [isSavingSnapshot, setIsSavingSnapshot] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [formData, setFormData] = useState<ReportExportInput & { notes?: string }>({
    eventName: initialMetadata?.eventName || defaultReportMetadata.eventName,
    divisionName: initialMetadata?.divisionName || defaultReportMetadata.divisionName,
    locationName: initialMetadata?.locationName || defaultReportMetadata.locationName,
    reportDate: initialMetadata?.reportDate || defaultReportMetadata.reportDate,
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
          errorData.error || `রপ্তানি ব্যর্থ হয়েছে (Status: ${res.status})`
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
        err instanceof Error ? err.message : "ফাইল ডাউনলোড করতে সমস্যা হয়েছে";
      setErrorMsg(message);
    } finally {
      setIsExportingPdf(false);
      setIsExportingExcel(false);
    }
  };

  const handleSaveSnapshotOnly = async () => {
    setErrorMsg(null);
    setIsSavingSnapshot(true);
    try {
      const res = await createManualReportSnapshotAction({
        reportType: "combined",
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

  const isBusy = isExportingPdf || isExportingExcel || isSavingSnapshot;

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger
        render={
          <Button
            variant="default"
            className="bg-primary hover:bg-primary/90 text-primary-foreground font-semibold flex items-center gap-2"
            disabled={disabled}
          >
            <Download className="h-4 w-4" />
            <span>প্রতিবেদন রপ্তানি (Export)</span>
          </Button>
        }
      />

      <DialogContent className="sm:max-w-[520px]">
        <DialogHeader>
          <DialogTitle className="text-lg font-bold flex items-center gap-2">
            <FileDown className="h-5 w-5 text-primary" />
            <span>সম্মিলিত প্রতিবেদন মুদ্রণ ও রপ্তানি</span>
          </DialogTitle>
          <DialogDescription className="text-xs text-muted-foreground">
            পিডিএফ বা এক্সেল ফাইল ডাউনলোডের পূর্বে অনুষ্ঠানের বিবরণ ও শিরোনাম যাচাই
            বা পরিবর্তন করুন। ডাউনলোডের সাথে সাথেই একটি অপরিবর্তনীয় স্ন্যাপশট সংরক্ষিত হবে।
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
              onChange={(e) =>
                setFormData((prev) => ({ ...prev, eventName: e.target.value }))
              }
              placeholder="অনুষ্ঠানের নাম লিখুন"
              className="text-sm"
              disabled={isBusy}
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="divisionName" className="text-xs font-semibold">
                বিভাগ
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
                placeholder="বিভাগের নাম"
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
                onChange={(e) =>
                  setFormData((prev) => ({
                    ...prev,
                    reportDate: e.target.value,
                  }))
                }
                placeholder="০১/১১/২০২৬"
                className="text-sm font-mono"
                disabled={isBusy}
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="locationName" className="text-xs font-semibold">
              স্থান / লোকেশন
            </Label>
            <Input
              id="locationName"
              value={formData.locationName}
              onChange={(e) =>
                setFormData((prev) => ({
                  ...prev,
                  locationName: e.target.value,
                }))
              }
              placeholder="লোকেশন"
              className="text-sm"
              disabled={isBusy}
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="notes" className="text-xs font-semibold">
              সংস্করণ নোট / শিরোনাম (ঐচ্ছিক)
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
              placeholder="উদাঃ চূড়ান্ত অনুমোদিত তালিকা"
              className="text-sm"
              disabled={isBusy}
            />
          </div>
        </div>

        <DialogFooter className="flex flex-col-reverse sm:flex-row gap-2 sm:justify-between items-stretch sm:items-center mt-2">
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

          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="flex items-center gap-1.5 border-emerald-600/30 text-emerald-800 dark:text-emerald-300 hover:bg-emerald-500/10 text-xs"
              onClick={() => handleDownload("xlsx")}
              disabled={isBusy}
            >
              {isExportingExcel ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <FileSpreadsheet className="h-3.5 w-3.5 text-emerald-600" />
              )}
              <span>এক্সেল (XLSX)</span>
            </Button>

            <Button
              type="button"
              size="sm"
              className="bg-primary hover:bg-primary/90 text-primary-foreground font-semibold flex items-center gap-1.5 text-xs"
              onClick={() => handleDownload("pdf")}
              disabled={isBusy}
            >
              {isExportingPdf ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <FileDown className="h-3.5 w-3.5" />
              )}
              <span>পিডিএফ (PDF)</span>
            </Button>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
