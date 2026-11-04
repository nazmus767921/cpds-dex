"use client";

import { useState } from "react";
import {
  Download,
  FileDown,
  FileSpreadsheet,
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
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [formData, setFormData] = useState<ReportExportInput & { notes?: string }>({
    reportTitle: initialMetadata?.reportTitle || defaultReportMetadata.reportTitle,
    eventName: initialMetadata?.eventName || defaultReportMetadata.eventName,
    divisionName: initialMetadata?.divisionName || defaultReportMetadata.divisionName,
    locationName: initialMetadata?.locationName || defaultReportMetadata.locationName,
    reportDate: initialMetadata?.reportDate || defaultReportMetadata.reportDate,
    departmentBadgePrefix: initialMetadata?.departmentBadgePrefix || defaultReportMetadata.departmentBadgePrefix || "১৬/",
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

  const isBusy = isExportingPdf || isExportingExcel;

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
            <span>রিপোর্ট ডাউনলোড</span>
          </Button>
        }
      />

      <DialogContent className="sm:max-w-[520px]">
        <DialogHeader>
          <DialogTitle className="text-lg font-bold flex items-center gap-2">
            <FileDown className="h-5 w-5 text-primary" />
            <span>সম্মিলিত রিপোর্ট ডাউনলোড</span>
          </DialogTitle>
          <DialogDescription className="text-xs text-muted-foreground">
            পিডিএফ বা এক্সেল ফাইল ডাউনলোডের পূর্বে অনুষ্ঠানের বিবরণ ও শিরোনাম যাচাই
            বা পরিবর্তন করুন। ডাউনলোডের সাথে সাথেই একটি সংরক্ষিত কপি সিস্টেমে জমা থাকবে।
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
              মূল শিরোনাম
            </Label>
            <Input
              id="reportTitle"
              value={formData.reportTitle}
              onChange={(e) =>
                setFormData((prev) => ({ ...prev, reportTitle: e.target.value }))
              }
              placeholder="যেমন: বিভাগীয় আনসার ডিভিশনের ব্যাজ বিতরণের নামীয় তালিকা"
              className="text-sm"
              disabled={isBusy}
            />
          </div>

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
              placeholder="অনুষ্ঠানের নাম"
              className="text-sm"
              disabled={isBusy}
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="divisionName" className="text-xs font-semibold">
              বিভাগের নাম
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
              প্রতিবেদনের তারিখ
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
            <Label htmlFor="locationName" className="text-xs font-semibold">
              স্থান / মাঠের নাম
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
              মন্তব্য / নোট (ঐচ্ছিক)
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

        <DialogFooter className="flex items-center justify-end gap-2 mt-2">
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
            <span>Excel ডাউনলোড</span>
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
            <span>PDF ডাউনলোড</span>
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
