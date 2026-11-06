"use client";

import { useState, useMemo } from "react";
import {
  Copy,
  Check,
  FileSpreadsheet,
  CheckCircle2,
  AlertCircle,
  Hash,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
} from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  computeBadgeAuditStats,
  type PersonBadgeItem,
} from "@/domain/people/badge-audit-service";
import { enToBnDigits } from "@/domain/reports/badge-type-mapper";
import { toast } from "sonner";
import { useI18n } from "@/lib/i18n";

export interface BadgeAuditSectionProps {
  personnelBadges: PersonBadgeItem[];
  defaultPrefix?: string;
}

export function BadgeAuditSection({
  personnelBadges,
  defaultPrefix = "১৬/",
}: BadgeAuditSectionProps) {
  const { locale, t } = useI18n();
  const isEn = locale === "en";

  const initialStats = useMemo(() => {
    return computeBadgeAuditStats(personnelBadges, defaultPrefix);
  }, [personnelBadges, defaultPrefix]);

  const [selectedPrefix, setSelectedPrefix] = useState<string>(
    initialStats.prefix || defaultPrefix
  );
  const [viewMode, setViewMode] = useState<"range" | "discrete">("range");
  const [hasCopied, setHasCopied] = useState(false);
  const [isExportingExcel, setIsExportingExcel] = useState(false);

  const stats = useMemo(() => {
    return computeBadgeAuditStats(personnelBadges, selectedPrefix);
  }, [personnelBadges, selectedPrefix]);

  const prefixOptions = useMemo(() => {
    const list = [...stats.availablePrefixes];
    if (defaultPrefix && !list.includes(defaultPrefix)) {
      list.unshift(defaultPrefix);
    }
    return list.length > 0 ? list : [defaultPrefix];
  }, [stats.availablePrefixes, defaultPrefix]);

  const handleCopy = async () => {
    if (stats.missingCount === 0) {
      toast.info(
        isEn
          ? "No missing badge numbers to copy."
          : "কপি করার মতো কোনো মিসিং ব্যাজ নম্বর নেই।"
      );
      return;
    }

    try {
      const textToCopy =
        viewMode === "range"
          ? stats.missingRanges.map((r) => r.labelBn).join(", ")
          : stats.missingBadgesBn.join(", ");

      await navigator.clipboard.writeText(textToCopy);
      setHasCopied(true);
      toast.success(
        isEn
          ? `Copied ${stats.missingCount} missing badge numbers to clipboard`
          : `${stats.missingCountBn}টি মিসিং ব্যাজ নম্বর কপি করা হয়েছে`
      );
      setTimeout(() => setHasCopied(false), 2000);
    } catch {
      toast.error(
        isEn
          ? "Failed to copy to clipboard"
          : "ক্লিপবোর্ডে কপি করতে সমস্যা হয়েছে"
      );
    }
  };

  const handleDownloadExcel = async () => {
    setIsExportingExcel(true);
    try {
      const endpoint = `/api/reports/badges/missing/xlsx?prefix=${encodeURIComponent(
        selectedPrefix
      )}`;
      const res = await fetch(endpoint);

      if (!res.ok) {
        throw new Error(
          isEn ? "Failed to download Excel file" : "এক্সেল ডাউনলোড ব্যর্থ হয়েছে"
        );
      }

      const blob = await res.blob();
      const safePrefix = selectedPrefix.replace(/[^\w\d]/g, "_");
      const defaultFilename = `missing-badges-${safePrefix}.xlsx`;

      const contentDisposition = res.headers.get("content-disposition");
      let downloadFilename = defaultFilename;
      if (contentDisposition) {
        const utf8Match = contentDisposition.match(/filename\*=UTF-8''([^;]+)/i);
        if (utf8Match && utf8Match[1]) {
          try {
            downloadFilename = decodeURIComponent(utf8Match[1]);
          } catch {
            // fallback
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
        isEn
          ? "Missing badges Excel downloaded successfully"
          : "মিসিং ব্যাজ এক্সেল সফলভাবে ডাউনলোড হয়েছে"
      );
    } catch (err) {
      toast.error(
        err instanceof Error
          ? err.message
          : isEn
          ? "Download failed"
          : "ডাউনলোড ব্যর্থ হয়েছে"
      );
    } finally {
      setIsExportingExcel(false);
    }
  };

  return (
    <Card className="border border-border shadow-none bg-card">
      <CardHeader className="p-4 sm:p-5 border-b border-border/60">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <Hash className="size-4 text-primary shrink-0" />
              <CardTitle className="text-base font-bold text-foreground">
                {t.reports.badgeAuditTitle}
              </CardTitle>
            </div>
            <CardDescription className="text-xs text-muted-foreground">
              {t.reports.badgeAuditDesc}
            </CardDescription>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <span className="text-xs text-muted-foreground font-medium">
              {isEn ? "Prefix:" : "প্রেফিক্স:"}
            </span>
            <Select
              value={selectedPrefix}
              onValueChange={(val) => { if (val) setSelectedPrefix(val); }}
            >
              <SelectTrigger className="h-8 w-28 text-xs font-mono font-medium">
                <SelectValue placeholder={selectedPrefix} />
              </SelectTrigger>
              <SelectContent>
                {prefixOptions.map((pfx) => (
                  <SelectItem key={pfx} value={pfx} className="text-xs font-mono">
                    {pfx}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>
      </CardHeader>

      <CardContent className="p-4 sm:p-5 space-y-4">
        {/* KPI Strip (4 Metrics) */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="p-3 rounded-md border border-border bg-muted/20 space-y-1">
            <span className="text-[11px] font-medium text-muted-foreground block">
              {isEn ? "Highest Badge No." : "সর্বোচ্চ ব্যাজ নং"}
            </span>
            <div className="text-lg sm:text-xl font-bold font-mono tabular-nums text-foreground">
              {selectedPrefix}
              {stats.maxBadgeNumberBn}
            </div>
          </div>

          <div className="p-3 rounded-md border border-border bg-muted/20 space-y-1">
            <span className="text-[11px] font-medium text-muted-foreground block">
              {isEn ? "Assigned Badges" : "বরাদ্দকৃত ব্যাজ"}
            </span>
            <div className="text-lg sm:text-xl font-bold font-mono tabular-nums text-emerald-600 dark:text-emerald-400">
              {stats.assignedCountBn} {isEn ? "issued" : "টি"}
            </div>
          </div>

          <div className="p-3 rounded-md border border-border bg-muted/20 space-y-1">
            <span className="text-[11px] font-medium text-muted-foreground block">
              {isEn ? "Missing Sequence Numbers" : "বাদ পড়া / মিসিং ব্যাজ"}
            </span>
            <div
              className={`text-lg sm:text-xl font-bold font-mono tabular-nums ${
                stats.missingCount > 0
                  ? "text-amber-600 dark:text-amber-400"
                  : "text-foreground"
              }`}
            >
              {stats.missingCountBn} {isEn ? "missing" : "টি"}
            </div>
          </div>

          <div className="p-3 rounded-md border border-border bg-muted/20 space-y-1">
            <span className="text-[11px] font-medium text-muted-foreground block">
              {isEn ? "Sequence Coverage" : "ধারাবাহিক কভারেজ"}
            </span>
            <div className="text-lg sm:text-xl font-bold font-mono tabular-nums text-foreground">
              {enToBnDigits(stats.coverageRate)}%
            </div>
          </div>
        </div>

        {/* Action Bar: View Switcher, Copy & Excel Export */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pt-1">
          <div className="flex items-center gap-1.5 p-1 rounded-md bg-muted/40 border border-border w-fit">
            <Button
              type="button"
              variant={viewMode === "range" ? "secondary" : "ghost"}
              size="sm"
              onClick={() => setViewMode("range")}
              className="h-7 text-xs px-2.5 font-medium"
            >
              {isEn ? "Grouped Ranges" : "রেঞ্জ আকারে"}
            </Button>
            <Button
              type="button"
              variant={viewMode === "discrete" ? "secondary" : "ghost"}
              size="sm"
              onClick={() => setViewMode("discrete")}
              className="h-7 text-xs px-2.5 font-medium"
            >
              {isEn ? "Discrete Badges" : "পৃথক ব্যাজ"}
            </Button>
          </div>

          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleCopy}
              disabled={stats.missingCount === 0}
              className="h-8 text-xs gap-1.5"
            >
              {hasCopied ? (
                <Check className="size-3.5 text-emerald-600" />
              ) : (
                <Copy className="size-3.5" />
              )}
              <span>{hasCopied ? (isEn ? "Copied" : "কপি হয়েছে") : (isEn ? "Copy List" : "কপি করুন")}</span>
            </Button>

            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleDownloadExcel}
              disabled={isExportingExcel || stats.missingCount === 0}
              className="h-8 text-xs gap-1.5"
            >
              <FileSpreadsheet className="size-3.5 text-emerald-600" />
              <span>{isExportingExcel ? (isEn ? "Exporting..." : "ডাউনলোড হচ্ছে...") : (isEn ? "Excel Export" : "এক্সেল ডাউনলোড")}</span>
            </Button>
          </div>
        </div>

        {/* Missing Badges Display Grid / Chips */}
        {stats.missingCount === 0 ? (
          <div className="p-4 rounded-md border border-emerald-500/20 bg-emerald-500/5 text-emerald-800 dark:text-emerald-300 flex items-center gap-2.5 text-xs sm:text-sm">
            <CheckCircle2 className="size-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
            <span>
              {isEn
                ? "No sequence gaps found — all badges from 1 to the highest badge number are allocated."
                : "কোনো ব্যাজ নম্বর বাদ পড়েনি — ১ থেকে সর্বোচ্চ ব্যাজ পর্যন্ত সকল নম্বর যথাযথভাবে বরাদ্দকৃত।"}
            </span>
          </div>
        ) : (
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs text-muted-foreground">
              <span>
                {viewMode === "range"
                  ? isEn
                    ? `Showing ${enToBnDigits(stats.missingRanges.length)} missing range(s):`
                    : `মোট ${enToBnDigits(stats.missingRanges.length)}টি রেঞ্জে বাদ পড়া নম্বরসমূহ:`
                  : isEn
                  ? `Showing all ${stats.missingCountBn} missing badge(s):`
                  : `সকল ${stats.missingCountBn}টি মিসিং ব্যাজ নম্বর:`}
              </span>
            </div>

            <div className="max-h-48 overflow-y-auto p-3 rounded-md border border-border bg-muted/10 flex flex-wrap gap-1.5">
              {viewMode === "range"
                ? stats.missingRanges.map((range) => (
                    <Badge
                      key={`${range.start}-${range.end}`}
                      variant="outline"
                      className="font-mono text-xs px-2 py-0.5 border-amber-500/30 bg-amber-500/10 text-amber-900 dark:text-amber-200"
                    >
                      {range.labelBn}
                    </Badge>
                  ))
                : stats.missingBadgesBn.map((badgeBn) => (
                    <Badge
                      key={badgeBn}
                      variant="outline"
                      className="font-mono text-xs px-2 py-0.5 border-border bg-card text-foreground"
                    >
                      {badgeBn}
                    </Badge>
                  ))}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
