"use client";

import { useState, useMemo } from "react";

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
  CopyIcon,
  CheckIcon,
  SpreadsheetIcon,
  CheckCircleIcon,
  ErrorCircleIcon,
  HashIcon,
} from "@/lib/icons";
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
          : "মিসিং ব্যাজ এক্সেল ডাউনলোড হয়েছে"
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
              <HashIcon className="size-4 text-primary shrink-0" />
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
        {/* 4-Column Baseline-Aligned Hairline KPI Strip */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-y-4 lg:gap-y-0 lg:divide-x lg:divide-border rounded-lg border border-border bg-muted/20 p-4">
          <div className="space-y-1 lg:pr-4">
            <span className="text-xs font-medium text-muted-foreground block">
              {isEn ? "Highest Badge No." : "সর্বোচ্চ ব্যাজ নং"}
            </span>
            <div className="text-xl font-semibold font-mono tabular-nums text-foreground">
              {selectedPrefix}
              {stats.maxBadgeNumberBn}
            </div>
          </div>

          <div className="space-y-1 lg:px-4">
            <span className="text-xs font-medium text-muted-foreground block">
              {isEn ? "Assigned Badges" : "বরাদ্দকৃত ব্যাজ"}
            </span>
            <div className="text-xl font-semibold font-mono tabular-nums text-foreground">
              {stats.assignedCountBn}
              <span className="text-xs font-normal text-muted-foreground ml-1.5 font-sans">
                {isEn ? "issued" : "টি"}
              </span>
            </div>
          </div>

          <div className="space-y-1 lg:px-4">
            <span className="text-xs font-medium text-muted-foreground block">
              {isEn ? "Missing Sequence Numbers" : "বাদ পড়া / মিসিং ব্যাজ"}
            </span>
            <div
              className={`text-xl font-semibold font-mono tabular-nums ${
                stats.missingCount > 0
                  ? "text-[var(--status-warning)]"
                  : "text-foreground"
              }`}
            >
              {stats.missingCountBn}
              <span className="text-xs font-normal text-muted-foreground ml-1.5 font-sans">
                {isEn ? "missing" : "টি"}
              </span>
            </div>
          </div>

          <div className="space-y-1 lg:pl-4">
            <span className="text-xs font-medium text-muted-foreground block">
              {isEn ? "Sequence Coverage" : "ধারাবাহিক কভারেজ"}
            </span>
            <div className="text-xl font-semibold font-mono tabular-nums text-foreground">
              {enToBnDigits(stats.coverageRate)}%
            </div>
          </div>
        </div>

        {/* Action Bar: View Switcher, CopyIcon & Excel Export */}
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
            >
              {hasCopied ? (
                <CheckIcon className="size-3.5 text-[var(--status-success-dot)]" />
              ) : (
                <CopyIcon className="size-3.5 text-muted-foreground" />
              )}
              <span>{hasCopied ? (isEn ? "Copied" : "কপি হয়েছে") : (isEn ? "Copy List" : "কপি করুন")}</span>
            </Button>

            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleDownloadExcel}
              disabled={isExportingExcel || stats.missingCount === 0}
            >
              <SpreadsheetIcon className="size-3.5 text-[var(--status-success)]" />
              <span>{isExportingExcel ? (isEn ? "Exporting..." : "ডাউনলোড হচ্ছে...") : (isEn ? "Excel Export" : "এক্সেল ডাউনলোড")}</span>
            </Button>
          </div>
        </div>

        {/* Missing Badges Display Grid / Chips */}
        {stats.missingCount === 0 ? (
          <div className="p-3.5 rounded-lg border border-[var(--status-success-border)] bg-[var(--status-success-bg)] text-[var(--status-success)] flex items-center gap-2.5 text-xs sm:text-sm">
            <CheckCircleIcon className="size-4 shrink-0 text-[var(--status-success-dot)]" />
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

            <div className="max-h-48 overflow-y-auto p-3 rounded-lg border border-border bg-muted/15 flex flex-wrap gap-1.5">
              {viewMode === "range"
                ? stats.missingRanges.map((range) => (
                    <Badge
                      key={`${range.start}-${range.end}`}
                      variant="warning"
                      className="font-mono text-xs"
                    >
                      {range.labelBn}
                    </Badge>
                  ))
                : stats.missingBadgesBn.map((badgeBn) => (
                    <Badge
                      key={badgeBn}
                      variant="outline"
                      className="font-mono text-xs"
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
