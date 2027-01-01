"use client";

import { useState, useCallback } from "react";
import Link from "next/link";

import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
} from "@/components/ui/card";
import {
  FilePdfIcon,
  SpreadsheetIcon,
  ArchiveIcon,
  ArrowLeftIcon,
  CalendarIcon,
  BuildingIcon,
  ClockIcon,
  UserIcon,
  ShieldCheckIcon,
  TagIcon,
  PrinterIcon,
  SpinnerIcon,
} from "@/lib/icons";
import {
  Table,
  TableHeader,
  TableBody,
  TableHead,
  TableRow,
  TableCell,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { getBadgeColorClass } from "@/lib/badge-colors";
import { formatBangladeshiPhone } from "@/domain/people/phone";
import { Button, buttonVariants } from "@/components/ui/button";
import { printReportFile } from "../lib/print-report";
import { usePrintShortcut } from "../hooks/use-print-shortcut";
import type { ReportRunDetail } from "../services/snapshot-service";
import type {
  CombinedReportPayload,
  GroupReportPayload,
  AllGroupsReportPayload,
} from "@/domain/reports/types";
import { useI18n } from "@/lib/i18n";
import { enToBnDigits } from "@/domain/reports/badge-type-mapper";

interface SnapshotDetailViewProps {
  detail: ReportRunDetail;
  canExport: boolean;
}

interface SnapshotDisplayRow {
  personId?: string;
  serialNo?: number;
  serialNoBn?: string;
  badgeNoOriginal?: string | null;
  badgeNo?: string | null;
  badgeTypeLabel?: string;
  name?: string;
  ansarId?: string | null;
  codeNo?: string | null;
  phone?: string | null;
  fatherName?: string | null;
  motherName?: string | null;
  designationName?: string | null;
  designationNameBn?: string | null;
  membershipRole?: string;
  tier?: string;
  groupLabel?: string;
}

export function SnapshotDetailView({
  detail,
  canExport,
}: SnapshotDetailViewProps) {
  const { t, locale } = useI18n();
  const [isPrinting, setIsPrinting] = useState(false);

  const handlePrint = useCallback(async () => {
    setIsPrinting(true);
    try {
      await printReportFile(
        `/api/reports/history/${detail.id}/download?format=pdf`,
        undefined,
        "PDF",
        { method: "GET" }
      );
    } finally {
      setIsPrinting(false);
    }
  }, [detail.id]);

  usePrintShortcut(
    () => {
      void handlePrint();
    },
    { enabled: canExport && !isPrinting }
  );
  // Extract rows depending on payload structure
  let rows: SnapshotDisplayRow[] = [];
  if (detail.reportType === "combined") {
    const payload = detail.snapshot.snapshotData as CombinedReportPayload;
    rows = (payload?.rows || []).map((r) => ({
      ...r,
      designationName: r.designationNameBn,
    }));
  } else if (detail.reportType === "group_single") {
    const payload = detail.snapshot.snapshotData as GroupReportPayload;
    rows = (payload?.rows || []).map((r) => ({
      ...r,
      badgeNoOriginal: r.badgeNo,
      designationName:
        r.membershipRole === "assistant_group_leader"
          ? "সহকারী গ্রুপ লিডার"
          : "সদস্য",
    }));
  } else if (detail.reportType === "group_all") {
    const payload = detail.snapshot.snapshotData as AllGroupsReportPayload;
    const groupsList = payload?.groups || [];
    rows = groupsList.flatMap((g) =>
      (g.rows || []).map((r) => ({
        ...r,
        badgeNoOriginal: r.badgeNo,
        designationName:
          r.membershipRole === "assistant_group_leader"
            ? "সহকারী গ্রুপ লিডার"
            : "সদস্য",
        groupLabel: g.exportSlug || g.groupName || `Group-${g.groupId}`,
      }))
    );
  }

  return (
    <div className="space-y-6">
      {/* Back button and navigation */}
      <div className="flex items-center gap-2">
        <Link
          href="/reports/history"
          className={buttonVariants({ variant: "ghost", size: "sm", className: "h-8 gap-1 text-xs" })}
        >
          <ArrowLeftIcon className="size-3.5" />
          <span>{t.reports.backToReportHistory}</span>
        </Link>
      </div>

      {/* Overview Card */}
      <Card className="border-border">
        <CardHeader className="border-b border-border px-5 py-4">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <CardTitle className="text-lg sm:text-xl font-bold text-foreground">
                  {detail.eventName}
                </CardTitle>
                <Badge variant="outline" className="text-xs">
                  {detail.reportType === "combined"
                    ? locale === "en" ? "Combined Report" : "সম্মিলিত প্রতিবেদন"
                    : detail.reportType === "group_single"
                    ? locale === "en" ? "Single Group Report" : "একক গ্রুপ প্রতিবেদন"
                    : locale === "en" ? "All Groups Report" : "সকল গ্রুপ প্রতিবেদন"}
                </Badge>
                {detail.notes && (
                  <Badge variant="secondary" className="text-xs font-normal">
                    <TagIcon className="size-3 mr-1" />
                    {detail.notes}
                  </Badge>
                )}
              </div>
              <CardDescription className="text-xs sm:text-sm mt-1 flex items-center gap-4 flex-wrap">
                <span className="inline-flex items-center gap-1 text-muted-foreground">
                  <BuildingIcon className="size-3.5" />
                  {detail.divisionName}
                </span>
                <span className="inline-flex items-center gap-1 text-muted-foreground">
                  <CalendarIcon className="size-3.5" />
                  {detail.reportDate}
                </span>
                <span className="inline-flex items-center gap-1 text-muted-foreground">
                  <ClockIcon className="size-3.5" />
                  {new Date(detail.createdAt).toLocaleString("bn-BD")}
                </span>
                <span className="inline-flex items-center gap-1 text-muted-foreground">
                  <UserIcon className="size-3.5" />
                  {detail.creatorName ?? detail.creatorEmail}
                </span>
              </CardDescription>
            </div>

            {/* Action buttons */}
            {canExport && (
              <div className="flex items-center gap-2 self-stretch sm:self-auto flex-wrap">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={isPrinting}
                  onClick={() => void handlePrint()}
                  className="flex-1 sm:flex-none"
                >
                  {isPrinting ? (
                    <SpinnerIcon className="size-3.5 animate-spin" />
                  ) : (
                    <PrinterIcon className="size-3.5 text-muted-foreground" />
                  )}
                  <span>{locale === "en" ? "Print" : "প্রিন্ট"}</span>
                </Button>
                <a
                  href={`/api/reports/history/${detail.id}/download?format=pdf`}
                  download
                  className={buttonVariants({ variant: "outline", size: "sm", className: "flex-1 sm:flex-none" })}
                >
                  <FilePdfIcon className="size-3.5 text-[var(--status-danger)]" />
                  <span>{t.reports.exportPdf}</span>
                </a>
                <a
                  href={`/api/reports/history/${detail.id}/download?format=xlsx`}
                  download
                  className={buttonVariants({ variant: "outline", size: "sm", className: "flex-1 sm:flex-none" })}
                >
                  <SpreadsheetIcon className="size-3.5 text-[var(--status-success)]" />
                  <span>{t.reports.exportExcel}</span>
                </a>
                {detail.reportType === "group_all" && (
                  <a
                    href={`/api/reports/history/${detail.id}/download?format=zip`}
                    download
                    className={buttonVariants({ variant: "outline", size: "sm", className: "flex-1 sm:flex-none" })}
                  >
                    <ArchiveIcon className="size-3.5 text-muted-foreground" />
                    <span>{locale === "en" ? "Download ZIP" : "ZIP ডাউনলোড"}</span>
                  </a>
                )}
              </div>
            )}
          </div>
        </CardHeader>

        <CardContent className="p-0">
          <div className="px-5 py-2.5 bg-muted/30 border-b border-border flex items-center justify-between text-xs text-muted-foreground">
            <span className="flex items-center gap-1.5">
              <ShieldCheckIcon className="size-4 text-primary shrink-0" />
              <span>
                {locale === "en"
                  ? `Immutable snapshot record (Total ${enToBnDigits(rows.length)} Ansar included)`
                  : `অপরিবর্তনীয় স্ন্যাপশট রেকর্ড (মোট ${enToBnDigits(rows.length)} জন অন্তর্ভুক্ত)`}
              </span>
            </span>
            <span className="font-mono text-xs">
              {locale === "en" ? "ID: " : "আইডি: "}{detail.snapshot.id}
            </span>
          </div>

          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow className="bg-muted/40 text-xs">
                  <TableHead className="px-4 py-2.5 text-center font-medium text-muted-foreground w-14">
                    {t.groupDetails.tableColSerial}
                  </TableHead>
                  <TableHead className="px-4 py-2.5 font-medium text-muted-foreground">
                    {t.groupDetails.tableColBadge}
                  </TableHead>
                  <TableHead className="px-4 py-2.5 font-medium text-muted-foreground">
                    {locale === "en" ? "Tier (Badge)" : "ধরন (রং)"}
                  </TableHead>
                  <TableHead className="px-4 py-2.5 font-medium text-muted-foreground">
                    {locale === "en" ? "Name & Identity" : "নাম ও পরিচয়"}
                  </TableHead>
                  <TableHead className="px-4 py-2.5 font-medium text-muted-foreground">
                    {locale === "en" ? "ID & Code" : "আইডি ও কোড"}
                  </TableHead>
                  <TableHead className="px-4 py-2.5 font-medium text-muted-foreground">
                    {t.groupDetails.tableColPhone}
                  </TableHead>
                  <TableHead className="px-4 py-2.5 font-medium text-muted-foreground">
                    {locale === "en" ? "Father & Mother" : "পিতা ও মাতা"}
                  </TableHead>
                  <TableHead className="px-4 py-2.5 font-medium text-muted-foreground">
                    {locale === "en" ? "Role / Designation" : "পদবি / ভূমিকা"}
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {rows.length === 0 ? (
                  <TableRow>
                    <TableCell
                      colSpan={8}
                      className="text-center py-8 text-xs text-muted-foreground"
                    >
                      স্ন্যাপশটে কোনো রেকর্ড নেই।
                    </TableCell>
                  </TableRow>
                ) : (
                  rows.map((row, idx) => {
                    return (
                      <TableRow key={row.personId || idx} className="text-xs hover:bg-muted/20">
                        <TableCell className="px-4 py-2 text-center font-mono tabular-nums text-muted-foreground">
                          {row.serialNoBn || row.serialNo || idx + 1}
                        </TableCell>
                        <TableCell className="px-4 py-2 font-mono font-semibold text-foreground">
                          {row.badgeNoOriginal || row.badgeNo || "—"}
                        </TableCell>
                        <TableCell className="px-4 py-2">
                          <span
                            className={`inline-flex items-center px-2 py-0.5 rounded-sm border text-xs font-medium select-none ${getBadgeColorClass(
                              row.badgeTypeLabel
                            )}`}
                          >
                            {row.badgeTypeLabel || "—"}
                          </span>
                        </TableCell>
                        <TableCell className="px-4 py-2 font-medium text-foreground">
                          {row.name || "—"}
                          {row.groupLabel && (
                            <span className="block text-xs text-muted-foreground font-mono">
                              {row.groupLabel}
                            </span>
                          )}
                        </TableCell>
                        <TableCell className="px-4 py-2 text-xs text-muted-foreground">
                          <div>আইডি: <span className="font-mono uppercase">{row.ansarId || "—"}</span></div>
                          <div>কার্ড: <span className="font-mono uppercase">{row.codeNo || "—"}</span></div>
                        </TableCell>
                        <TableCell className="px-4 py-2 font-mono tabular-nums text-xs text-muted-foreground">
                          {row.phone ? formatBangladeshiPhone(row.phone) : "—"}
                        </TableCell>
                        <TableCell className="px-4 py-2 text-muted-foreground text-xs">
                          <div>পিতা: {row.fatherName || "—"}</div>
                          <div>মাতা: {row.motherName || "—"}</div>
                        </TableCell>
                        <TableCell className="px-4 py-2 text-muted-foreground">
                          {row.designationName || (row.membershipRole === "assistant_group_leader" ? "সহকারী গ্রুপ লিডার" : "সদস্য")}
                        </TableCell>
                      </TableRow>
                    );
                  })
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
