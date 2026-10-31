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

  const [formData, setFormData] = useState<ReportExportInput>({
    eventName: initialMetadata?.eventName || defaultReportMetadata.eventName,
    divisionName: initialMetadata?.divisionName || defaultReportMetadata.divisionName,
    locationName: initialMetadata?.locationName || defaultReportMetadata.locationName,
    reportDate: initialMetadata?.reportDate || defaultReportMetadata.reportDate,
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
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = defaultFilename;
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

  const isSingle = mode === "single";

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger
        render={
          <Button
            variant={isSingle ? "default" : "default"}
            className="font-semibold flex items-center gap-2"
            disabled={disabled}
          >
            <Download className="h-4 w-4" />
            <span>{isSingle ? "গ্রুপ রিপোর্ট রপ্তানি" : "সকল গ্রুপ রপ্তানি (Bulk Export)"}</span>
          </Button>
        }
      />
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="text-xl font-bold">
            {isSingle ? "গ্রুপ রিপোর্ট ডাউনলোড ও কাস্টমাইজেশন" : "সকল গ্রুপের রিপোর্ট ডাউনলোড ও কাস্টমাইজেশন"}
          </DialogTitle>
          <DialogDescription className="text-sm text-muted-foreground">
            {isSingle
              ? "মুদ্রিত রিপোর্টের হেডার মেটাডাটা যাচাই বা সংশোধন করে ডাউনলোড করুন।"
              : "একসাথে সকল সক্রিয় গ্রুপের সমন্বিত এক্সেল বা পিডিএফ ফাইল ডাউনলোড করুন।"}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-2">
          {errorMsg && (
            <Alert variant="destructive">
              <AlertCircle className="h-4 w-4" />
              <AlertDescription className="text-sm font-medium">{errorMsg}</AlertDescription>
            </Alert>
          )}

          <div className="space-y-1.5">
            <Label htmlFor="eventName" className="text-sm font-semibold">
              অনুষ্ঠানের নাম
            </Label>
            <Input
              id="eventName"
              value={formData.eventName}
              onChange={(e) => setFormData((prev) => ({ ...prev, eventName: e.target.value }))}
              placeholder="জলসায়ে ওরস পাক-এ-শাহ চন্দ্রপুরী - ২০২৬"
              className="text-base sm:text-sm"
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="divisionName" className="text-sm font-semibold">
              বিভাগের নাম
            </Label>
            <Input
              id="divisionName"
              value={formData.divisionName}
              onChange={(e) => setFormData((prev) => ({ ...prev, divisionName: e.target.value }))}
              placeholder="খানায়ে তাবারক পরিবেশন মাঠ"
              className="text-base sm:text-sm"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="locationName" className="text-sm font-semibold">
                স্থান / সেকশন
              </Label>
              <Input
                id="locationName"
                value={formData.locationName}
                onChange={(e) => setFormData((prev) => ({ ...prev, locationName: e.target.value }))}
                placeholder="চন্দ্রপাড়া, সদরপুর, ফরিদপুর"
                className="text-base sm:text-sm"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="reportDate" className="text-sm font-semibold">
                তারিখ
              </Label>
              <Input
                id="reportDate"
                value={formData.reportDate}
                onChange={(e) => setFormData((prev) => ({ ...prev, reportDate: e.target.value }))}
                placeholder="০১/১১/২০২৬"
                className="text-base sm:text-sm font-mono"
              />
            </div>
          </div>
        </div>

        <DialogFooter className="flex-col sm:flex-col gap-2 pt-2">
          {isSingle ? (
            <div className="grid grid-cols-2 gap-3 w-full">
              <Button
                type="button"
                variant="outline"
                className="flex items-center justify-center gap-2 border-emerald-600 text-emerald-800 hover:bg-emerald-500/10 font-bold"
                onClick={() => handleDownload("single-xlsx")}
                disabled={loadingType !== null}
              >
                {loadingType === "single-xlsx" ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <FileSpreadsheet className="h-4 w-4 text-emerald-600" />
                )}
                <span>এক্সেল (.xlsx)</span>
              </Button>
              <Button
                type="button"
                className="flex items-center justify-center gap-2 bg-destructive hover:bg-destructive/90 text-destructive-foreground font-bold"
                onClick={() => handleDownload("single-pdf")}
                disabled={loadingType !== null}
              >
                {loadingType === "single-pdf" ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <FileDown className="h-4 w-4" />
                )}
                <span>পিডিএফ (.pdf)</span>
              </Button>
            </div>
          ) : (
            <div className="flex flex-col gap-2 w-full">
              <Button
                type="button"
                variant="outline"
                className="flex items-center justify-center gap-2 border-emerald-600 text-emerald-800 hover:bg-emerald-500/10 font-bold w-full"
                onClick={() => handleDownload("all-xlsx")}
                disabled={loadingType !== null}
              >
                {loadingType === "all-xlsx" ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <FileSpreadsheet className="h-4 w-4 text-emerald-600" />
                )}
                <span>সমন্বিত এক্সেল (প্রতি গ্রুপে আলাদা ট্যাব)</span>
              </Button>

              <div className="grid grid-cols-2 gap-2 w-full">
                <Button
                  type="button"
                  variant="outline"
                  className="flex items-center justify-center gap-2 font-bold"
                  onClick={() => handleDownload("all-pdf")}
                  disabled={loadingType !== null}
                >
                  {loadingType === "all-pdf" ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <FileDown className="h-4 w-4 text-rose-600" />
                  )}
                  <span>একত্রিত পিডিএফ বুক</span>
                </Button>
                <Button
                  type="button"
                  className="flex items-center justify-center gap-2 bg-primary hover:bg-primary/90 text-primary-foreground font-bold"
                  onClick={() => handleDownload("all-zip")}
                  disabled={loadingType !== null}
                >
                  {loadingType === "all-zip" ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Archive className="h-4 w-4" />
                  )}
                  <span>সকল পিডিএফ জিপ (.zip)</span>
                </Button>
              </div>
            </div>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
