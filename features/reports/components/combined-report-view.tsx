"use client";

import { useState, useMemo, useCallback } from "react";
import Link from "next/link";

import { Button, buttonVariants } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { enToBnDigits } from "@/domain/reports/badge-type-mapper";
import {
  formatIsoToBnDate,
  formatReportEventForExport,
  type CurrentReportEvent,
} from "../schemas/report-export-schema";
import {
  FilePdfIcon,
  SpreadsheetIcon,
  ArrowLeftIcon,
  SpinnerIcon,
  WarningIcon,
  CalendarIcon,
  BuildingIcon,
  MembersIcon,
  PrinterIcon,
} from "@/lib/icons";
import { downloadReportFile } from "../lib/download-report";
import { printReportFile } from "../lib/print-report";
import { usePrintShortcut } from "../hooks/use-print-shortcut";
import { CombinedReportPreviewTable } from "./combined-report-preview-table";
import { useI18n } from "@/lib/i18n";
import type { CombinedReportPayload } from "@/domain/reports/types";

interface CombinedReportViewProps {
  initialEvent: CurrentReportEvent;
  payload: CombinedReportPayload;
}

export function CombinedReportView({
  initialEvent,
  payload,
}: CombinedReportViewProps) {
  const { locale } = useI18n();
  const [downloadingAction, setDownloadingAction] = useState<string | null>(null);
  const [printFrameMode, setPrintFrameMode] = useState(false);

  const eventMetadata = useMemo(
    () => formatReportEventForExport(initialEvent),
    [initialEvent]
  );

  const handleDownload = async (
    actionKey: string,
    url: string,
    fallbackName: string,
    label: string
  ) => {
    setDownloadingAction(actionKey);
    try {
      await downloadReportFile(url, eventMetadata, fallbackName, label);
    } finally {
      setDownloadingAction(null);
    }
  };

  const handlePrint = useCallback(async () => {
    setDownloadingAction("combined-print");
    try {
      await printReportFile(
        "/api/reports/combined/pdf",
        eventMetadata,
        locale === "en" ? "Combined Report PDF" : "সম্মিলিত তালিকা PDF"
      );
    } finally {
      setDownloadingAction(null);
    }
  }, [eventMetadata, locale]);

  usePrintShortcut(
    () => {
      void handlePrint();
    },
    { enabled: downloadingAction === null }
  );

  const hasIssues = payload.readiness.issues.length > 0;
  const criticalErrors = payload.readiness.issues.filter(
    (issue) => issue.severity === "error"
  );
  const warnings = payload.readiness.issues.filter(
    (issue) => issue.severity === "warning"
  );

  return (
    <div className="flex flex-col gap-4 min-h-[calc(100vh-7rem)] w-full max-w-full overflow-x-hidden">
      {/* Top Navigation & Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between border-b border-border pb-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <Link
              href="/reports"
              className={buttonVariants({
                variant: "ghost",
                size: "sm",
                className: "h-8 px-2 text-xs text-muted-foreground hover:text-foreground gap-1.5 active:scale-[0.98] transition-transform",
              })}
            >
              <ArrowLeftIcon className="size-3.5" />
              <span>{locale === "en" ? "Report Centre" : "রিপোর্ট সেন্টারে ফিরুন"}</span>
            </Link>
          </div>
          <div className="flex flex-wrap items-center gap-2.5 pt-0.5">
            <h1 className="text-xl sm:text-2xl font-semibold text-foreground">
              {locale === "en"
                ? "Combined Roster Review & Export"
                : "সম্মিলিত তালিকা পর্যালোচনা ও ডাউনলোড"}
            </h1>
            <Badge
              variant="secondary"
              className="font-mono tabular-nums text-xs font-semibold"
            >
              {locale === "en"
                ? `Total ${enToBnDigits(payload.rows.length)} Ansar`
                : `মোট ${enToBnDigits(payload.rows.length)} জন আনসার`}
            </Badge>
          </div>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground pt-1">
            <span className="flex items-center gap-1.5">
              <BuildingIcon className="size-3.5 text-muted-foreground shrink-0" />
              <span>{eventMetadata.eventName}</span>
            </span>
            <span className="flex items-center gap-1.5">
              <MembersIcon className="size-3.5 text-muted-foreground shrink-0" />
              <span>{eventMetadata.divisionName}</span>
            </span>
            <span className="flex items-center gap-1.5">
              <CalendarIcon className="size-3.5 text-muted-foreground shrink-0" />
              <span className="tabular-nums">
                {formatIsoToBnDate(eventMetadata.reportDate)}
              </span>
            </span>
          </div>
        </div>

        {/* Action Buttons: A4 Print Frame Toggle, Direct PDF & Excel Download */}
        <div className="flex flex-wrap items-center gap-2 self-start sm:self-center shrink-0">
          <Button
            type="button"
            variant={printFrameMode ? "secondary" : "outline"}
            size="sm"
            onClick={() => setPrintFrameMode((prev) => !prev)}
            aria-pressed={printFrameMode}
            className="gap-1.5"
          >
            <PrinterIcon className="size-3.5 text-muted-foreground" />
            <span>{locale === "en" ? "A4 Sheet Preview" : "A4 মুদ্রণ ফ্রেম"}</span>
          </Button>

          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={downloadingAction !== null}
            onClick={() => void handlePrint()}
          >
            {downloadingAction === "combined-print" ? (
              <SpinnerIcon className="size-3.5 animate-spin" />
            ) : (
              <PrinterIcon className="size-3.5 text-muted-foreground" />
            )}
            <span>{locale === "en" ? "Print" : "প্রিন্ট"}</span>
          </Button>

          <Button
            variant="outline"
            size="sm"
            disabled={downloadingAction !== null}
            onClick={() =>
              handleDownload(
                "combined-pdf",
                "/api/reports/combined/pdf",
                "combined-report.pdf",
                locale === "en" ? "Combined Report PDF" : "সম্মিলিত তালিকা PDF"
              )
            }
          >
            {downloadingAction === "combined-pdf" ? (
              <SpinnerIcon className="size-3.5 animate-spin" />
            ) : (
              <FilePdfIcon className="size-3.5 text-[var(--status-danger)]" />
            )}
            <span>{locale === "en" ? "Download PDF" : "PDF ডাউনলোড"}</span>
          </Button>

          <Button
            size="sm"
            disabled={downloadingAction !== null}
            onClick={() =>
              handleDownload(
                "combined-xlsx",
                "/api/reports/combined/xlsx",
                "combined-report.xlsx",
                locale === "en" ? "Combined Report Excel" : "সম্মিলিত তালিকা Excel"
              )
            }
          >
            {downloadingAction === "combined-xlsx" ? (
              <SpinnerIcon className="size-3.5 animate-spin" />
            ) : (
              <SpreadsheetIcon className="size-3.5" />
            )}
            <span>{locale === "en" ? "Download Excel" : "Excel ডাউনলোড"}</span>
          </Button>
        </div>
      </div>

      {/* Readiness Warning / Issue Alert (if any issues exist) */}
      {hasIssues && (
        <Alert
          variant={criticalErrors.length > 0 ? "destructive" : "default"}
          className="border-border bg-card p-3 sm:p-4 shrink-0"
        >
          <WarningIcon
            className={`size-4 shrink-0 ${
              criticalErrors.length > 0
                ? "text-destructive"
                : "text-[var(--status-warning)]"
            }`}
          />
          <div className="ml-2 flex-1">
            <AlertTitle className="text-xs sm:text-sm font-semibold flex items-center gap-2">
              <span>
                {locale === "en"
                  ? "Readiness Notices Detected"
                  : "রিপোর্টে সতর্কতা ও পর্যবেক্ষণ"}
              </span>
              <Badge variant="outline" className="text-xs font-mono tabular-nums">
                {enToBnDigits(payload.readiness.issues.length)}{" "}
                {locale === "en" ? "notices" : "টি বিষয়"}
              </Badge>
            </AlertTitle>
            <AlertDescription className="text-xs text-muted-foreground mt-1">
              <div className="space-y-1">
                {payload.readiness.issues.slice(0, 3).map((issue, idx) => (
                  <div key={idx} className="flex items-start gap-1.5">
                    <span className="text-muted-foreground">•</span>
                    <span>{issue.messageBn}</span>
                  </div>
                ))}
                {payload.readiness.issues.length > 3 && (
                  <p className="text-xs text-muted-foreground pt-0.5">
                    {locale === "en"
                      ? `... and ${enToBnDigits(payload.readiness.issues.length - 3)} more items visible in Report Centre.`
                      : `... এবং আরও ${enToBnDigits(payload.readiness.issues.length - 3)}টি বিষয় মূল রিপোর্ট সেন্টারে দৃশ্যমান।`}
                  </p>
                )}
              </div>
            </AlertDescription>
          </div>
        </Alert>
      )}

      {/* Virtualized Roster Preview Table — Fluid Viewport or A4 Document Sheet Frame */}
      <div
        className={
          printFrameMode
            ? "flex-1 min-h-[500px] flex flex-col overflow-hidden mx-auto w-full max-w-[920px] rounded-lg border border-border bg-card p-4 sm:p-6"
            : "flex-1 min-h-[500px] flex flex-col overflow-hidden w-full"
        }
      >
        {printFrameMode && (
          <div className="text-center border-b border-border pb-4 mb-4 space-y-1 shrink-0">
            <p className="text-xs font-medium text-muted-foreground">
              বিসমিল্লাহির রাহমানির রাহিম
            </p>
            <h2 className="text-base sm:text-lg font-bold text-foreground">
              চন্দ্রপাড়া পাক দরবার শরীফ
            </h2>
            <p className="text-xs sm:text-sm font-medium text-foreground">
              {eventMetadata.eventName} — {eventMetadata.divisionName}
            </p>
            <p className="text-xs text-muted-foreground tabular-nums">
              তারিখ: {formatIsoToBnDate(eventMetadata.reportDate)} • মোট{" "}
              {enToBnDigits(payload.rows.length)} জন আনসার
            </p>
          </div>
        )}
        <CombinedReportPreviewTable
          rows={payload.rows}
          metadata={eventMetadata}
          hideExportDialog
        />
      </div>
    </div>
  );
}
