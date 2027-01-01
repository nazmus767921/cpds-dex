"use client";

import { useState, useMemo } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

import { Button, buttonVariants } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
  CardFooter,
} from "@/components/ui/card";
import {
  FilePdfIcon,
  SpreadsheetIcon,
  ArchiveIcon,
  EyeIcon,
  EditIcon,
  CheckCircleIcon,
  WarningIcon,
  HistoryIcon,
  ArrowRightIcon,
  SpinnerIcon,
  CalendarIcon,
  BuildingIcon,
  SearchIcon,
  CheckIcon,
  ChevronsUpDownIcon,
  MembersIcon,
  PrinterIcon,
} from "@/lib/icons";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { enToBnDigits } from "@/domain/reports/badge-type-mapper";
import { bnToEnDigits } from "@/domain/people/badge-sorter";
import { cn } from "@/lib/utils";
import {
  formatIsoToBnDate,
  formatReportEventForExport,
  type CurrentReportEvent,
} from "../schemas/report-export-schema";
import { downloadReportFile } from "../lib/download-report";
import { printReportFile } from "../lib/print-report";
import { EditReportEventDialog } from "./edit-report-event-dialog";
import { BadgeAuditSection } from "./badge-audit-section";
import { useIssues } from "@/features/issues/components/issues-provider";
import { isValidIssueCategoryCode } from "@/features/issues/types";
import { useI18n } from "@/lib/i18n";

import type {
  CombinedReportPayload,
  GroupReportPayload,
} from "@/domain/reports/types";
import type { GroupedIssueItem } from "../lib/issue-fix-links";
import type { ReportRunListItem } from "../services/snapshot-service";

interface ReportCentreViewProps {
  initialEvent: CurrentReportEvent;
  canConfigure: boolean;
  combinedPayload: CombinedReportPayload;
  allGroups: GroupReportPayload[];
  groupedIssues: GroupedIssueItem[];
  recentRuns: ReportRunListItem[];
  personnelBadges?: { badgeNoOriginal?: string | null }[];
}

const TYPE_CONFIG: Record<string, { label: string; badgeClass: string }> = {
  combined: {
    label: "সম্মিলিত তালিকা",
    badgeClass: "bg-[var(--status-info-bg)] text-[var(--status-info)] border-[var(--status-info-border)]",
  },
  leadership: {
    label: "শীর্ষ নেতৃত্ব তালিকা",
    badgeClass: "bg-[var(--status-warning-bg)] text-[var(--status-warning)] border-[var(--status-warning-border)]",
  },
  group_single: {
    label: "একক গ্রুপ",
    badgeClass: "bg-[var(--status-success-bg)] text-[var(--status-success)] border-[var(--status-success-border)]",
  },
  group_all: {
    label: "সকল গ্রুপ",
    badgeClass: "bg-secondary text-secondary-foreground border-border",
  },
};

export function ReportCentreView({
  initialEvent,
  canConfigure,
  combinedPayload,
  allGroups,
  groupedIssues,
  recentRuns,
  personnelBadges = [],
}: ReportCentreViewProps) {
  const leadershipCount =
    (combinedPayload.readiness.tierCounts?.deputyHead ?? 0) +
    (combinedPayload.readiness.tierCounts?.assistantDeputyHead ?? 0) +
    (combinedPayload.readiness.tierCounts?.groupLeader ?? 0);
  const router = useRouter();
  const { locale, t } = useI18n();
  const [currentEvent, setCurrentEvent] = useState<CurrentReportEvent>(initialEvent);
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const { openQuickFix } = useIssues();

  const [selectedGroupId, setSelectedGroupId] = useState<string>("");
  const [downloadingAction, setDownloadingAction] = useState<string | null>(null);
  const [groupComboboxOpen, setGroupComboboxOpen] = useState(false);

  const eventMetadata = useMemo(
    () => formatReportEventForExport(currentEvent),
    [currentEvent]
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

  const handlePrint = async (
    actionKey: string,
    url: string,
    label: string
  ) => {
    setDownloadingAction(actionKey);
    try {
      await printReportFile(url, eventMetadata, label);
    } finally {
      setDownloadingAction(null);
    }
  };

  const selectedGroup = allGroups.find((g) => g.groupId === selectedGroupId);

  const isEn = locale === "en";
  const fmt = (val: number | string) => (isEn ? String(val) : enToBnDigits(val));

  return (
    <div className="space-y-3 pb-6">
      {/* Unified Fused Report Command Sheet */}
      <div className="command-sheet">
        {/* Strip 1: Event Identity, Readiness Pill & Settings Action */}
        <div className="command-sheet-header">
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 min-w-0">
            <h1 className="text-base sm:text-[17px] font-semibold text-foreground leading-snug">
              {isEn ? "Reports" : "রিপোর্ট"}
            </h1>
            <span className="text-border" aria-hidden="true">·</span>
            <span className="text-xs sm:text-[13px] font-medium text-foreground truncate">
              {currentEvent.eventName}
            </span>
            <span className="hidden md:inline text-border" aria-hidden="true">·</span>
            <span className="hidden md:inline-flex items-center gap-1 text-xs text-muted-foreground">
              <BuildingIcon className="size-3 text-muted-foreground/70" />
              {currentEvent.divisionName}
            </span>
            <span className="hidden sm:inline text-border" aria-hidden="true">·</span>
            <span className="hidden sm:inline-flex items-center gap-1 text-xs font-mono tabular-nums text-muted-foreground">
              <CalendarIcon className="size-3 text-muted-foreground/70" />
              {isEn ? currentEvent.reportDate : formatIsoToBnDate(currentEvent.reportDate)}
            </span>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {combinedPayload.readiness.isReady ? (
              <span className="inline-flex items-center gap-1.5 h-8 px-2.5 rounded-[4px] border border-[var(--status-success-border)] bg-[var(--status-success-bg)] text-[var(--status-success)] text-xs font-medium">
                <span aria-hidden="true" className="size-1.5 rounded-full bg-[var(--status-success-dot)]" />
                {isEn ? "Ready" : "প্রস্তুত"}
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 h-8 px-2.5 rounded-[4px] border border-[var(--status-warning-border)] bg-[var(--status-warning-bg)] text-[var(--status-warning)] text-xs font-medium">
                <WarningIcon className="size-3.5 text-[var(--status-warning-dot)]" />
                {isEn
                  ? `${groupedIssues.length} warning(s)`
                  : `${enToBnDigits(groupedIssues.length)}টি সতর্কতা`}
              </span>
            )}

            {canConfigure && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => setEditDialogOpen(true)}
                className="gap-1.5"
              >
                <EditIcon className="size-3.5 text-muted-foreground" />
                <span>{isEn ? "Edit Settings" : "সম্পাদনা"}</span>
              </Button>
            )}
          </div>
        </div>

        {/* Optional Warning Strip (only rendered when readiness has issues) */}
        {!combinedPayload.readiness.isReady && (
          <div className="px-3.5 py-2 border-b border-[var(--status-warning-border)] bg-[var(--status-warning-bg)] space-y-2">
            <div className="flex items-center justify-between gap-2 flex-wrap text-xs">
              <span className="font-semibold text-[var(--status-warning)] inline-flex items-center gap-1.5">
                <WarningIcon className="size-3.5 text-[var(--status-warning-dot)]" />
                {isEn
                  ? `${groupedIssues.length} item(s) need attention`
                  : `${enToBnDigits(groupedIssues.length)}টি বিষয় ঠিক করা দরকার`}
              </span>
              <div className="flex items-center gap-3">
                <span className="text-muted-foreground">
                  {isEn ? "Download is available despite warnings" : "সতর্কতা সত্ত্বেও ডাউনলোড করা যাবে"}
                </span>
                <Link
                  href="/issues"
                  className="text-primary hover:underline font-semibold whitespace-nowrap"
                >
                  {isEn ? "Open Issues →" : "সমস্যা কেন্দ্র →"}
                </Link>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-1.5">
              {groupedIssues.map((issue) => (
                <div
                  key={issue.code}
                  className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-[4px] bg-card border border-[var(--status-warning-border)] text-xs"
                >
                  <span className="text-foreground truncate">{issue.summaryBn}</span>
                  {isValidIssueCategoryCode(issue.code) ? (
                    <button
                      type="button"
                      onClick={() => {
                        if (isValidIssueCategoryCode(issue.code)) {
                          openQuickFix(issue.code);
                        }
                      }}
                      className="text-primary hover:underline font-semibold text-xs whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-[2px]"
                    >
                      {issue.actionTextBn}
                    </button>
                  ) : (
                    <Link
                      href={issue.href}
                      className="text-primary hover:underline font-semibold text-xs whitespace-nowrap shrink-0"
                    >
                      {issue.actionTextBn}
                    </Link>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Strip 2: Fused 2×2 Hairline Export Matrix */}
        <div className="grid grid-cols-1 md:grid-cols-2">
          {/* Quadrant 1: সম্মিলিত তালিকা */}
          <div className="p-4 border-b border-border md:border-r flex flex-col justify-between gap-3 hover:bg-muted/15 transition-colors">
            <div className="space-y-1">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-sm font-semibold text-foreground">
                  {isEn ? "Combined Roster" : "সম্মিলিত তালিকা"}
                </h2>
                <Badge variant="secondary" className="font-mono tabular-nums">
                  {fmt(combinedPayload.readiness.totalIncludedRows)} {isEn ? "persons" : "জন"}
                </Badge>
              </div>
              <p className="text-xs text-muted-foreground leading-relaxed">
                {isEn
                  ? "Complete roster of all Ansar and leaders across 4 tiers"
                  : "৪ স্তরের পদমর্যাদা অনুসারে সকল দায়িত্বশীল ও আনসারের পূর্ণাঙ্গ তালিকা"}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <Link
                href="/reports/combined"
                className={buttonVariants({
                  variant: "secondary",
                  size: "sm",
                  className: "border border-border",
                })}
              >
                <EyeIcon className="size-3.5 text-muted-foreground" />
                <span>{isEn ? "Preview" : "প্রিভিউ দেখুন"}</span>
              </Link>
              <div className="flex items-center gap-1.5 ml-auto flex-wrap justify-end">
                <Button
                  variant="outline"
                  size="sm"
                  disabled={downloadingAction !== null}
                  onClick={() =>
                    handlePrint(
                      "combined-print",
                      "/api/reports/combined/pdf",
                      "সম্মিলিত তালিকা PDF"
                    )
                  }
                >
                  {downloadingAction === "combined-print" ? (
                    <SpinnerIcon className="size-3.5 animate-spin" />
                  ) : (
                    <PrinterIcon className="size-3.5 text-muted-foreground" />
                  )}
                  <span>{isEn ? "Print" : "প্রিন্ট"}</span>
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
                      "সম্মিলিত তালিকা PDF"
                    )
                  }
                >
                  {downloadingAction === "combined-pdf" ? (
                    <SpinnerIcon className="size-3.5 animate-spin" />
                  ) : (
                    <FilePdfIcon className="size-3.5 text-[var(--status-danger)]" />
                  )}
                  <span>PDF</span>
                </Button>
                <Button
                  size="sm"
                  disabled={downloadingAction !== null}
                  onClick={() =>
                    handleDownload(
                      "combined-xlsx",
                      "/api/reports/combined/xlsx",
                      "combined-report.xlsx",
                      "সম্মিলিত তালিকা Excel"
                    )
                  }
                >
                  {downloadingAction === "combined-xlsx" ? (
                    <SpinnerIcon className="size-3.5 animate-spin" />
                  ) : (
                    <SpreadsheetIcon className="size-3.5" />
                  )}
                  <span>Excel</span>
                </Button>
              </div>
            </div>
          </div>

          {/* Quadrant 2: শীর্ষ নেতৃত্ব ও গ্রুপ লিডার */}
          <div className="p-4 border-b border-border flex flex-col justify-between gap-3 hover:bg-muted/15 transition-colors">
            <div className="space-y-1">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-sm font-semibold text-foreground">
                  {isEn ? "Leadership Roster" : "শীর্ষ নেতৃত্ব ও গ্রুপ লিডার"}
                </h2>
                <Badge variant="secondary" className="font-mono tabular-nums">
                  {fmt(leadershipCount)} {isEn ? "leaders" : "জন"}
                </Badge>
              </div>
              <p className="text-xs text-muted-foreground leading-relaxed">
                {isEn
                  ? "Roster of Deputy Head, Assistant Deputy Heads, and Group Leaders only"
                  : "শুধুমাত্র উপ-প্রধান, সহকারী উপ-প্রধান ও গ্রুপ লিডারদের সমন্বয়ে প্রস্তুত তালিকা"}
              </p>
            </div>

            <div className="flex items-center justify-end gap-1.5 flex-wrap">
              <Button
                variant="outline"
                size="sm"
                disabled={downloadingAction !== null}
                onClick={() =>
                  handlePrint(
                    "leadership-print",
                    "/api/reports/leadership/pdf",
                    "শীর্ষ নেতৃত্ব তালিকা PDF"
                  )
                }
              >
                {downloadingAction === "leadership-print" ? (
                  <SpinnerIcon className="size-3.5 animate-spin" />
                ) : (
                  <PrinterIcon className="size-3.5 text-muted-foreground" />
                )}
                <span>{isEn ? "Print" : "প্রিন্ট"}</span>
              </Button>
              <Button
                variant="outline"
                size="sm"
                disabled={downloadingAction !== null}
                onClick={() =>
                  handleDownload(
                    "leadership-pdf",
                    "/api/reports/leadership/pdf",
                    "leadership-report.pdf",
                    "শীর্ষ নেতৃত্ব তালিকা PDF"
                  )
                }
              >
                {downloadingAction === "leadership-pdf" ? (
                  <SpinnerIcon className="size-3.5 animate-spin" />
                ) : (
                  <FilePdfIcon className="size-3.5 text-[var(--status-danger)]" />
                )}
                <span>PDF</span>
              </Button>
              <Button
                variant="outline"
                size="sm"
                disabled={downloadingAction !== null}
                onClick={() =>
                  handleDownload(
                    "leadership-xlsx",
                    "/api/reports/leadership/xlsx",
                    "leadership-report.xlsx",
                    "শীর্ষ নেতৃত্ব তালিকা Excel"
                  )
                }
              >
                {downloadingAction === "leadership-xlsx" ? (
                  <SpinnerIcon className="size-3.5 animate-spin" />
                ) : (
                  <SpreadsheetIcon className="size-3.5 text-[var(--status-success)]" />
                )}
                <span>Excel</span>
              </Button>
            </div>
          </div>

          {/* Quadrant 3: সকল গ্রুপ */}
          <div className="p-4 border-b md:border-b-0 md:border-r border-border flex flex-col justify-between gap-3 hover:bg-muted/15 transition-colors">
            <div className="space-y-1">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-sm font-semibold text-foreground">
                  {isEn ? "All Groups" : "সকল গ্রুপ"}
                </h2>
                <Badge variant="secondary" className="font-mono tabular-nums">
                  {fmt(allGroups.length)} {isEn ? "groups" : "টি গ্রুপ"}
                </Badge>
              </div>
              <p className="text-xs text-muted-foreground leading-relaxed">
                {isEn
                  ? "Individual group rosters compiled into a single document or ZIP"
                  : "প্রত্যেকটি গ্রুপের আনসার তালিকা একক নথিতে বা জিপ ফাইলে"}
              </p>
            </div>

            <div className="flex items-center justify-end gap-1.5 flex-wrap">
              <Button
                variant="outline"
                size="sm"
                disabled={downloadingAction !== null}
                onClick={() =>
                  handlePrint(
                    "all-print",
                    "/api/reports/groups/all/pdf",
                    "সকল গ্রুপ PDF"
                  )
                }
              >
                {downloadingAction === "all-print" ? (
                  <SpinnerIcon className="size-3.5 animate-spin" />
                ) : (
                  <PrinterIcon className="size-3.5 text-muted-foreground" />
                )}
                <span>{isEn ? "Print" : "প্রিন্ট"}</span>
              </Button>
              <Button
                variant="outline"
                size="sm"
                disabled={downloadingAction !== null}
                onClick={() =>
                  handleDownload(
                    "all-pdf",
                    "/api/reports/groups/all/pdf",
                    "all-groups-rosters.pdf",
                    "সকল গ্রুপ PDF"
                  )
                }
              >
                {downloadingAction === "all-pdf" ? (
                  <SpinnerIcon className="size-3.5 animate-spin" />
                ) : (
                  <FilePdfIcon className="size-3.5 text-[var(--status-danger)]" />
                )}
                <span>PDF</span>
              </Button>
              <Button
                variant="outline"
                size="sm"
                disabled={downloadingAction !== null}
                onClick={() =>
                  handleDownload(
                    "all-xlsx",
                    "/api/reports/groups/all/xlsx",
                    "all-groups-rosters.xlsx",
                    "সকল গ্রুপ Excel"
                  )
                }
              >
                {downloadingAction === "all-xlsx" ? (
                  <SpinnerIcon className="size-3.5 animate-spin" />
                ) : (
                  <SpreadsheetIcon className="size-3.5 text-[var(--status-success)]" />
                )}
                <span>Excel</span>
              </Button>
              <Button
                variant="outline"
                size="sm"
                disabled={downloadingAction !== null}
                onClick={() =>
                  handleDownload(
                    "all-zip",
                    "/api/reports/groups/all/zip",
                    "all-groups.zip",
                    "সকল গ্রুপ ZIP"
                  )
                }
              >
                {downloadingAction === "all-zip" ? (
                  <SpinnerIcon className="size-3.5 animate-spin" />
                ) : (
                  <ArchiveIcon className="size-3.5 text-muted-foreground" />
                )}
                <span>ZIP</span>
              </Button>
            </div>
          </div>

          {/* Quadrant 4: একটি গ্রুপ */}
          <div className="p-4 flex flex-col justify-between gap-3 hover:bg-muted/15 transition-colors">
            <div className="space-y-1">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-sm font-semibold text-foreground">
                  {isEn ? "Single Group" : "একটি গ্রুপ"}
                </h2>
                <Badge variant="outline" className="font-normal">
                  {isEn ? "Single Selection" : "একক নির্বাচন"}
                </Badge>
              </div>
              <p className="text-xs text-muted-foreground leading-relaxed">
                {isEn
                  ? "Download roster for a specific group"
                  : "নির্দিষ্ট গ্রুপের আনসার তালিকা সরাসরি ডাউনলোড করুন"}
              </p>
            </div>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-1.5">
              <div className="flex-1 min-w-0">
                <Popover open={groupComboboxOpen} onOpenChange={setGroupComboboxOpen}>
                  <PopoverTrigger
                    render={
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        role="combobox"
                        aria-expanded={groupComboboxOpen}
                        aria-label={locale === "en" ? "Select group" : "গ্রুপ নির্বাচন করুন"}
                        className="w-full justify-between px-3 font-normal text-left bg-card"
                      >
                        {selectedGroup ? (
                          <span className="flex items-center gap-1.5 truncate min-w-0 flex-1">
                            <MembersIcon className="size-3.5 text-muted-foreground shrink-0" />
                            <span className="font-medium text-foreground truncate">
                              {selectedGroup.leader?.name || selectedGroup.exportSlug || selectedGroup.groupName}
                            </span>
                            {selectedGroup.leader?.badgeNo && (
                              <span className="font-mono tabular-nums text-[11px] px-1.5 py-0.5 rounded-[4px] border border-border bg-muted/60 text-muted-foreground shrink-0">
                                {fmt(selectedGroup.leader.badgeNo)}
                              </span>
                            )}
                          </span>
                        ) : (
                          <span className="text-muted-foreground flex items-center gap-1.5 truncate">
                            <MembersIcon className="size-3.5 text-muted-foreground/70 shrink-0" />
                            <span>{isEn ? "Select group (leader or badge)..." : "গ্রুপ বাছুন (লিডার বা ব্যাজ)..."}</span>
                          </span>
                        )}
                        <ChevronsUpDownIcon className="size-3.5 shrink-0 opacity-50 ml-1" />
                      </Button>
                    }
                  />
                  <PopoverContent
                    className="w-[--anchor-width] min-w-[340px] sm:min-w-[430px] p-0 border border-border bg-popover text-popover-foreground shadow-lg rounded-lg overflow-hidden"
                    align="start"
                    side="bottom"
                    sideOffset={4}
                  >
                    <Command
                      filter={(value, search) => {
                        const term = search.toLowerCase().trim();
                        if (!term) return 1;
                        const termEn = bnToEnDigits(term);
                        const termBn = enToBnDigits(term);
                        const val = value.toLowerCase();
                        if (val.includes(term) || val.includes(termEn) || val.includes(termBn)) {
                          return 1;
                        }
                        return 0;
                      }}
                    >
                      <CommandInput
                        placeholder={isEn ? "Search by leader name or badge..." : "লিডারের নাম বা ব্যাজ দিয়ে খুঁজুন..."}
                        className="h-9 text-xs"
                      />
                      <CommandList className="max-h-72 overflow-y-auto p-1">
                        <CommandEmpty className="py-6 text-center text-xs text-muted-foreground">
                          {isEn ? "No groups found" : "কোনো গ্রুপ পাওয়া যায়নি"}
                        </CommandEmpty>
                        <CommandGroup>
                          {allGroups.map((g) => {
                            const isSelected = g.groupId === selectedGroupId;
                            const badgeBn = g.leader?.badgeNo ? enToBnDigits(g.leader.badgeNo) : "";
                            const badgeEn = g.leader?.badgeNo ? bnToEnDigits(g.leader.badgeNo) : "";
                            const badgeDisplay = isEn ? badgeEn : badgeBn;
                            const leaderName = g.leader?.name || g.exportSlug || g.groupName;
                            const searchToken = `${leaderName} ${badgeBn} ${badgeEn} ${g.groupName} ${g.exportSlug}`.toLowerCase();

                            return (
                              <CommandItem
                                key={g.groupId}
                                value={searchToken}
                                onSelect={() => {
                                  setSelectedGroupId(g.groupId);
                                  setGroupComboboxOpen(false);
                                }}
                                className={cn(
                                  "group/row flex items-center gap-2 py-1.5 px-2 rounded-[5px] cursor-pointer text-xs",
                                  isSelected && "bg-primary/8"
                                )}
                              >
                                {/* Fixed-width aligned badge column (zero zigzag) */}
                                <span
                                  className={cn(
                                    "w-14 shrink-0 font-mono tabular-nums text-[11px] inline-flex items-center gap-1",
                                    isSelected ? "text-primary font-semibold" : "text-muted-foreground"
                                  )}
                                >
                                  {isSelected && (
                                    <CheckIcon className="size-3 shrink-0 text-primary" />
                                  )}
                                  <span className="truncate">{badgeDisplay || "—"}</span>
                                </span>

                                {/* Leader Name */}
                                <span className="font-medium text-foreground truncate flex-1 min-w-0">
                                  {leaderName}
                                </span>

                                {/* Member Count */}
                                <span className="text-[11px] font-mono tabular-nums text-muted-foreground shrink-0 w-12 text-right">
                                  {fmt(g.totalMembers)} {isEn ? "" : "জন"}
                                </span>

                                {/* Direct 1-Click PDF / XLSX Quick Export */}
                                <div
                                  className="flex items-center gap-1 shrink-0 opacity-75 group-hover/row:opacity-100 group-data-[selected=true]/row:opacity-100 transition-opacity"
                                  onClick={(e) => e.stopPropagation()}
                                >
                                  <button
                                    type="button"
                                    disabled={downloadingAction !== null}
                                    onClick={() => {
                                      handlePrint(
                                        `group-print-${g.groupId}`,
                                        `/api/reports/groups/${g.groupId}/pdf`,
                                        "গ্রুপ PDF"
                                      );
                                    }}
                                    aria-label={isEn ? `Print ${leaderName}` : `${leaderName} প্রিন্ট`}
                                    title={isEn ? "Print" : "প্রিন্ট করুন"}
                                    className="inline-flex items-center justify-center h-6 w-6 rounded-[4px] border border-border bg-card text-muted-foreground hover:text-foreground hover:bg-muted transition-colors disabled:opacity-40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                                  >
                                    {downloadingAction === `group-print-${g.groupId}` ? (
                                      <SpinnerIcon className="size-3 animate-spin" />
                                    ) : (
                                      <PrinterIcon className="size-3" aria-hidden="true" />
                                    )}
                                  </button>
                                  <button
                                    type="button"
                                    disabled={downloadingAction !== null}
                                    onClick={() => {
                                      const fallback = `${g.exportSlug || "group"}.pdf`;
                                      handleDownload(
                                        `group-pdf-${g.groupId}`,
                                        `/api/reports/groups/${g.groupId}/pdf`,
                                        fallback,
                                        "গ্রুপ PDF"
                                      );
                                    }}
                                    aria-label={`${leaderName} PDF`}
                                    title={isEn ? "Download PDF" : "PDF ডাউনলোড"}
                                    className="h-6 px-1.5 rounded-[4px] border border-border bg-card text-[10px] font-semibold text-foreground hover:bg-muted transition-colors disabled:opacity-40"
                                  >
                                    {downloadingAction === `group-pdf-${g.groupId}` ? (
                                      <SpinnerIcon className="size-3 animate-spin" />
                                    ) : (
                                      "PDF"
                                    )}
                                  </button>
                                  <button
                                    type="button"
                                    disabled={downloadingAction !== null}
                                    onClick={() => {
                                      const fallback = `${g.exportSlug || "group"}.xlsx`;
                                      handleDownload(
                                        `group-xlsx-${g.groupId}`,
                                        `/api/reports/groups/${g.groupId}/xlsx`,
                                        fallback,
                                        "গ্রুপ Excel"
                                      );
                                    }}
                                    aria-label={`${leaderName} Excel`}
                                    title={isEn ? "Download Excel" : "Excel ডাউনলোড"}
                                    className="h-6 px-1.5 rounded-[4px] border border-border bg-card text-[10px] font-semibold text-primary hover:bg-primary/10 transition-colors disabled:opacity-40"
                                  >
                                    {downloadingAction === `group-xlsx-${g.groupId}` ? (
                                      <SpinnerIcon className="size-3 animate-spin" />
                                    ) : (
                                      "XLS"
                                    )}
                                  </button>
                                </div>
                              </CommandItem>
                            );
                          })}
                        </CommandGroup>
                      </CommandList>
                      <div className="flex items-center justify-between px-2.5 py-1.5 border-t border-border bg-muted/35 text-[11px] text-muted-foreground">
                        <span className="font-mono tabular-nums">
                          {isEn ? `${allGroups.length} groups` : `মোট ${enToBnDigits(allGroups.length)}টি গ্রুপ`}
                        </span>
                        <span>
                          {isEn ? "↵ Select · or click PDF/XLS" : "↵ নির্বাচন · অথবা সরাসরি PDF/XLS"}
                        </span>
                      </div>
                    </Command>
                  </PopoverContent>
                </Popover>
              </div>

              <div className="flex items-center gap-1.5 shrink-0 flex-wrap">
                <Button
                  variant="outline"
                  size="sm"
                  disabled={!selectedGroupId || downloadingAction !== null}
                  onClick={() => {
                    if (!selectedGroupId) return;
                    handlePrint(
                      `group-print-${selectedGroupId}`,
                      `/api/reports/groups/${selectedGroupId}/pdf`,
                      "গ্রুপ PDF"
                    );
                  }}
                  className="flex-1 sm:flex-initial"
                >
                  {downloadingAction === `group-print-${selectedGroupId}` ? (
                    <SpinnerIcon className="size-3.5 animate-spin" />
                  ) : (
                    <PrinterIcon className="size-3.5 text-muted-foreground" />
                  )}
                  <span>{isEn ? "Print" : "প্রিন্ট"}</span>
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  disabled={!selectedGroupId || downloadingAction !== null}
                  onClick={() => {
                    if (!selectedGroupId) return;
                    const fallback = `${selectedGroup?.exportSlug || "group"}.pdf`;
                    handleDownload(
                      `group-pdf-${selectedGroupId}`,
                      `/api/reports/groups/${selectedGroupId}/pdf`,
                      fallback,
                      "গ্রুপ PDF"
                    );
                  }}
                  className="flex-1 sm:flex-initial"
                >
                  {downloadingAction === `group-pdf-${selectedGroupId}` ? (
                    <SpinnerIcon className="size-3.5 animate-spin" />
                  ) : (
                    <FilePdfIcon className="size-3.5 text-[var(--status-danger)]" />
                  )}
                  <span>PDF</span>
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  disabled={!selectedGroupId || downloadingAction !== null}
                  onClick={() => {
                    if (!selectedGroupId) return;
                    const fallback = `${selectedGroup?.exportSlug || "group"}.xlsx`;
                    handleDownload(
                      `group-xlsx-${selectedGroupId}`,
                      `/api/reports/groups/${selectedGroupId}/xlsx`,
                      fallback,
                      "গ্রুপ Excel"
                    );
                  }}
                  className="flex-1 sm:flex-initial"
                >
                  {downloadingAction === `group-xlsx-${selectedGroupId}` ? (
                    <SpinnerIcon className="size-3.5 animate-spin" />
                  ) : (
                    <SpreadsheetIcon className="size-3.5" />
                  )}
                  <span>Excel</span>
                </Button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Badge Audit & Sequence Statistics */}
      <BadgeAuditSection
        personnelBadges={personnelBadges}
        defaultPrefix={currentEvent.departmentBadgePrefix || "১৬/"}
      />

      {/* ④ আগের রিপোর্ট Command Sheet */}
      <div className="command-sheet">
        <div className="command-sheet-toolbar">
          <div className="flex items-center gap-2">
            <HistoryIcon className="size-3.5 text-muted-foreground" />
            <h2 className="text-xs font-semibold text-foreground">
              {isEn ? "Report History" : "আগের রিপোর্ট"}
            </h2>
            <span className="font-mono tabular-nums text-[11px] text-muted-foreground">
              {fmt(recentRuns.length)}
            </span>
          </div>
          <Link
            href="/reports/history"
            className="text-xs text-primary hover:underline inline-flex items-center gap-1 font-medium"
          >
            <span>{isEn ? "View all" : "সব দেখুন"}</span>
            <ArrowRightIcon className="size-3" />
          </Link>
        </div>

        {recentRuns.length === 0 ? (
          <div className="p-6 text-center text-xs text-muted-foreground">
            {isEn
              ? "No previous reports generated or archived yet."
              : "এখনো কোনো পূর্ববর্তী রিপোর্ট তৈরি বা সংরক্ষিত হয়নি।"}
          </div>
        ) : (
          <Table>
            <TableHeader className="bg-muted">
              <TableRow className="hover:bg-transparent">
                <TableHead className="w-36">{isEn ? "Date & Time" : "তারিখ ও সময়"}</TableHead>
                <TableHead className="w-28">{isEn ? "Type" : "ধরন"}</TableHead>
                <TableHead>{isEn ? "Event & Description" : "অনুষ্ঠান ও বিবরণ"}</TableHead>
                <TableHead className="w-24 text-right">{isEn ? "Ansar" : "আনসার"}</TableHead>
                <TableHead className="w-32">{isEn ? "Created By" : "তৈরি করেছেন"}</TableHead>
                <TableHead className="w-28 text-right">{isEn ? "Download" : "ডাউনলোড"}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {recentRuns.map((run) => {
                const typeCfg = TYPE_CONFIG[run.reportType] || {
                  label: run.reportType,
                  badgeClass: "",
                };
                return (
                  <TableRow key={run.id}>
                    <TableCell className="text-xs font-mono tabular-nums text-muted-foreground whitespace-nowrap">
                      {new Date(run.createdAt).toLocaleString(
                        isEn ? "en-GB" : "bn-BD",
                        {
                          month: "short",
                          day: "numeric",
                          hour: "2-digit",
                          minute: "2-digit",
                        }
                      )}
                    </TableCell>
                    <TableCell>
                      <Badge
                        variant="outline"
                        className={`text-[11px] font-medium ${typeCfg.badgeClass}`}
                      >
                        {typeCfg.label}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-xs">
                      <div className="font-semibold text-foreground line-clamp-1">
                        {run.eventName}
                      </div>
                      <div className="text-[11px] text-muted-foreground line-clamp-1">
                        {run.divisionName}
                      </div>
                    </TableCell>
                    <TableCell className="text-right font-mono font-medium text-xs tabular-nums">
                      {fmt(run.rowCount)}
                    </TableCell>
                    <TableCell className="text-xs text-muted-foreground">
                      <span className="line-clamp-1">
                        {run.creatorName ?? (isEn ? "System" : "সিস্টেম")}
                      </span>
                    </TableCell>
                    <TableCell className="text-right whitespace-nowrap">
                      <Link
                        href={`/reports/history/${run.id}`}
                        className="text-xs text-primary hover:underline font-medium inline-flex items-center gap-0.5"
                      >
                        <span>{isEn ? "Archived Copy" : "সংরক্ষিত কপি"}</span>
                        <ArrowRightIcon className="size-3" />
                      </Link>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        )}
      </div>

      {/* Edit Event Dialog */}
      <EditReportEventDialog
        open={editDialogOpen}
        onOpenChange={setEditDialogOpen}
        event={currentEvent}
        onSaved={(updated) => setCurrentEvent(updated)}
      />
    </div>
  );
}
