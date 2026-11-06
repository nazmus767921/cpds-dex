"use client";

import { useState } from "react";
import { UploadCloud, FileText, AlertCircle, Download } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { uploadAndStageCsvAction } from "../actions/import-actions";
import type { ColumnMapping } from "@/domain/imports/column-mapper";
import { useI18n } from "@/lib/i18n";

interface ImportUploadStepProps {
  onStaged: (data: {
    batchId: string;
    detectedMapping: ColumnMapping;
    unmappedHeaders: string[];
    missingRequiredFields: string[];
    filename: string;
  }) => void;
}

export function ImportUploadStep({ onStaged }: ImportUploadStepProps) {
  const { t, locale } = useI18n();
  const [file, setFile] = useState<File | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selected = e.target.files?.[0];
    if (selected) {
      const lower = selected.name.toLowerCase();
      if (!lower.endsWith(".csv") && !lower.endsWith(".xlsx")) {
        setError("অনুগ্রহ করে শুধুমাত্র .xlsx বা .csv ফরম্যাটের ফাইল নির্বাচন করুন");
        setFile(null);
        return;
      }
      setError(null);
      setFile(selected);
    }
  };

  const handleUpload = async () => {
    if (!file) return;

    setIsUploading(true);
    setError(null);

    const formData = new FormData();
    formData.append("file", file);

    const res = await uploadAndStageCsvAction(formData);

    setIsUploading(false);
    if (!res.success || !res.batchId || !res.detectedMapping) {
      setError(res.error || "ফাইল আপলোড করতে ব্যর্থ হয়েছে");
      return;
    }

    onStaged({
      batchId: res.batchId,
      detectedMapping: res.detectedMapping,
      unmappedHeaders: res.unmappedHeaders || [],
      missingRequiredFields: res.missingRequiredFields || [],
      filename: file.name,
    });
  };

  const downloadSampleCsv = () => {
    const sample = `নাম,আইডি নং,কার্ড নং,মোবাইল নং,ব্যাজ নং,পিতার নাম,মাতার নাম,পদবি
মোঃ রফিকুল ইসলাম,001234,045,01711223344,১৬/১,আব্দুল কাদের,ফাতেমা বেগম,উপ-প্রধান
নাজমুল হক,001235,046,01822334455,১৬/২,মোহাম্মদ আলী,রোকেয়া খাতুন,সহকারী উপ-প্রধান - ১`;

    const blob = new Blob(["\uFEFF" + sample], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.setAttribute("download", "sample_personnel_roster.csv");
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="space-y-6 max-w-2xl mx-auto">
      <Card className="shadow-none border border-border">
        <CardHeader>
          <CardTitle>{t.imports.fileSelectionTitle}</CardTitle>
          <CardDescription>
            {t.imports.fileSelectionDesc}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          {error && (
            <Alert variant="destructive">
              <AlertCircle className="h-4 w-4" />
              <AlertTitle>{locale === "en" ? "Error" : "ত্রুটি"}</AlertTitle>
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}

          <div className="border-2 border-dashed rounded-lg p-8 text-center hover:bg-muted/30 transition-colors">
            <UploadCloud className="mx-auto h-12 w-12 text-muted-foreground mb-4" />
            <div className="space-y-2">
              <label
                htmlFor="file-upload-input"
                className="cursor-pointer text-primary font-medium hover:underline inline-block text-base"
              >
                {t.imports.browseFiles}
                <input
                  id="file-upload-input"
                  type="file"
                  accept=".csv, .xlsx, application/vnd.openxmlformats-officedocument.spreadsheetml.sheet, text/csv"
                  className="sr-only"
                  onChange={handleFileChange}
                  disabled={isUploading}
                />
              </label>
              <p className="text-sm text-muted-foreground">{t.imports.dragDropText}</p>
            </div>
            {file && (
              <div className="mt-4 inline-flex items-center gap-2 p-2 px-3 bg-primary/10 rounded-md text-sm font-medium">
                <FileText className="h-4 w-4 text-primary" />
                <span>{file.name}</span>
                <span className="text-muted-foreground text-xs">({(file.size / 1024).toFixed(1)} KB)</span>
              </div>
            )}
          </div>

          <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pt-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={downloadSampleCsv}
              className="w-full sm:w-auto active:scale-[0.96] transition-transform"
            >
              <Download className="h-4 w-4 mr-2" />
              {t.imports.downloadSampleCsv}
            </Button>

            <Button
              type="button"
              disabled={!file || isUploading}
              onClick={handleUpload}
              className="w-full sm:w-auto active:scale-[0.96] transition-transform"
            >
              {isUploading ? t.imports.uploadingState : t.imports.processAndProceed}
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
