"use client";

import { useState, useMemo } from "react";
import Link from "next/link";
import {
  FileText,
  FileSpreadsheet,
  Archive,
  Eye,
  Edit2,
  CheckCircle2,
  AlertTriangle,
  History,
  ArrowRight,
  Loader2,
  Calendar,
  Building2,
  Search,
  Check,
  ChevronsUpDown,
  Users,
} from "lucide-react";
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
import { EditReportEventDialog } from "./edit-report-event-dialog";
import { BadgeAuditSection } from "./badge-audit-section";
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
  const { locale, t } = useI18n();
  const [currentEvent, setCurrentEvent] = useState<CurrentReportEvent>(initialEvent);
  const [editDialogOpen, setEditDialogOpen] = useState(false);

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

  const selectedGroup = allGroups.find((g) => g.groupId === selectedGroupId);

  return (
    <div className="space-y-6 pb-8">
      {/* Top Header */}
      <div>
        <h1 className="text-xl sm:text-2xl font-semibold text-foreground text-balance">
          {locale === "en" ? "Reports" : "রিপোর্ট"}
        </h1>
        <p className="text-xs sm:text-sm text-muted-foreground mt-0.5 text-pretty">
          {locale === "en"
            ? "Report generation, export, and historical archive"
            : "প্রতিবেদন তৈরি, সরাসরি ডাউনলোড ও সংরক্ষিত কপি"}
        </p>
      </div>

      {/* ① চলতি অনুষ্ঠানের তথ্য Card */}
      <Card>
        <CardContent className="p-4 sm:p-5">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div className="space-y-1.5 flex-1">
              <div className="flex items-center gap-2">
                <span className="text-xs font-medium px-2 py-0.5 bg-primary/10 text-primary rounded-md">
                  {locale === "en" ? "Active Event" : "চলতি অনুষ্ঠান"}
                </span>
                <span className="text-sm sm:text-base font-semibold text-foreground">
                  {currentEvent.eventName}
                </span>
              </div>
              <div className="text-xs text-muted-foreground flex flex-wrap items-center gap-x-3 gap-y-1">
                <span className="inline-flex items-center gap-1">
                  <Building2 className="size-3.5 text-muted-foreground/70" />
                  {locale === "en" ? "Division:" : "বিভাগ:"}{" "}
                  <span className="font-medium text-foreground">{currentEvent.divisionName}</span>
                </span>
                <span className="inline-flex items-center gap-1">
                  <Calendar className="size-3.5 text-muted-foreground/70" />
                  {locale === "en" ? "Date:" : "তারিখ:"}{" "}
                  <span className="font-mono tabular-nums font-medium text-foreground">
                    {formatIsoToBnDate(currentEvent.reportDate)}
                  </span>
                </span>
              </div>
            </div>

            {canConfigure && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => setEditDialogOpen(true)}
                className="shrink-0 gap-1.5 h-8 text-xs"
              >
                <Edit2 className="size-3.5" />
                <span>{locale === "en" ? "Edit Settings" : "সম্পাদনা"}</span>
              </Button>
            )}
          </div>
        </CardContent>
      </Card>

      {/* ② প্রস্তুতি Section */}
      <div>
        {combinedPayload.readiness.isReady ? (
          <div className="p-3.5 rounded-xl border border-[var(--status-success-border)] bg-[var(--status-success-bg)] flex items-center justify-between gap-3 text-xs sm:text-sm text-[var(--status-success)]">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="size-4 shrink-0 text-[var(--status-success-dot)]" />
              <span className="font-medium">
                {locale === "en"
                  ? "All good — no issues found, reports are ready to download."
                  : "সব ঠিক আছে — কোনো সমস্যা নেই, রিপোর্ট ডাউনলোডের জন্য প্রস্তুত।"}
              </span>
            </div>
            <Badge variant="success" className="shrink-0">
              {locale === "en" ? "Ready" : "প্রস্তুত"}
            </Badge>
          </div>
        ) : (
          <div className="p-4 rounded-xl border border-[var(--status-warning-border)] bg-[var(--status-warning-bg)] text-foreground space-y-2.5">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <div className="flex items-center gap-2 font-semibold text-xs sm:text-sm text-[var(--status-warning)]">
                <AlertTriangle className="size-4 shrink-0 text-[var(--status-warning-dot)]" />
                <span>
                  {locale === "en"
                    ? `${enToBnDigits(groupedIssues.length)} item(s) need attention`
                    : `${enToBnDigits(groupedIssues.length)}টি বিষয় ঠিক করা দরকার`}
                </span>
              </div>
              <span className="text-xs text-muted-foreground">
                {locale === "en" ? "Download is available despite warnings" : "সতর্কতা সত্ত্বেও ডাউনলোড করা যাবে"}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2 pt-0.5">
              {groupedIssues.map((issue) => (
                <div
                  key={issue.code}
                  className="flex items-center justify-between gap-2 px-3 py-2 rounded-lg bg-card border border-[var(--status-warning-border)] text-xs"
                >
                  <span className="text-foreground truncate">{issue.summaryBn}</span>
                  <Link
                    href={issue.href}
                    className="text-primary hover:underline font-semibold text-xs whitespace-nowrap shrink-0"
                  >
                    {issue.actionTextBn}
                  </Link>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* ③ রিপোর্ট ডাউনলোড Section (Balanced 2×2 Executive Export Matrix) */}
      <div className="space-y-3">
        <h2 className="text-sm font-semibold text-foreground">
          {locale === "en" ? "Report Downloads" : "রিপোর্ট ডাউনলোড"}
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Card 1: সম্মিলিত তালিকা */}
          <Card className="flex flex-col justify-between">
            <CardHeader className="p-5 pb-3">
              <div className="flex items-center justify-between gap-2">
                <CardTitle className="text-base font-semibold text-foreground">
                  {locale === "en" ? "Combined Roster" : "সম্মিলিত তালিকা"}
                </CardTitle>
                <Badge variant="secondary" className="font-mono tabular-nums">
                  {enToBnDigits(combinedPayload.readiness.totalIncludedRows)} {locale === "en" ? "persons" : "জন"}
                </Badge>
              </div>
              <CardDescription>
                {locale === "en" ? "Complete roster of all personnel and leaders across 4 tiers" : "৪ স্তরের পদমর্যাদা অনুসারে সকল দায়িত্বশীল ও আনসারের পূর্ণাঙ্গ তালিকা"}
              </CardDescription>
            </CardHeader>

            <CardFooter className="p-5 pt-2 flex flex-wrap items-center gap-2">
              <Link
                href="/reports/combined"
                className={buttonVariants({
                  variant: "secondary",
                  size: "sm",
                  className: "border border-border",
                })}
              >
                <Eye className="size-3.5 text-muted-foreground" />
                <span>{locale === "en" ? "Preview" : "প্রিভিউ দেখুন"}</span>
              </Link>
              <div className="flex items-center gap-2 ml-auto">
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
                    <Loader2 className="size-3.5 animate-spin" />
                  ) : (
                    <FileText className="size-3.5 text-muted-foreground" />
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
                    <Loader2 className="size-3.5 animate-spin" />
                  ) : (
                    <FileSpreadsheet className="size-3.5" />
                  )}
                  <span>Excel</span>
                </Button>
              </div>
            </CardFooter>
          </Card>

          {/* Card 2: শীর্ষ নেতৃত্ব ও গ্রুপ লিডার */}
          <Card className="flex flex-col justify-between">
            <CardHeader className="p-5 pb-3">
              <div className="flex items-center justify-between gap-2">
                <CardTitle className="text-base font-semibold text-foreground">
                  {locale === "en" ? "Leadership Roster" : "শীর্ষ নেতৃত্ব ও গ্রুপ লিডার"}
                </CardTitle>
                <Badge variant="secondary" className="font-mono tabular-nums">
                  {enToBnDigits(leadershipCount)} {locale === "en" ? "leaders" : "জন"}
                </Badge>
              </div>
              <CardDescription>
                {locale === "en"
                  ? "Roster of Deputy Head, Assistant Deputy Heads, and Group Leaders only"
                  : "শুধুমাত্র উপ-প্রধান, সহকারী উপ-প্রধান ও গ্রুপ লিডারদের সমন্বয়ে প্রস্তুত তালিকা"}
              </CardDescription>
            </CardHeader>

            <CardFooter className="p-5 pt-2 flex items-center justify-end gap-2">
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
                  <Loader2 className="size-3.5 animate-spin" />
                ) : (
                  <FileText className="size-3.5 text-muted-foreground" />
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
                  <Loader2 className="size-3.5 animate-spin" />
                ) : (
                  <FileSpreadsheet className="size-3.5 text-muted-foreground" />
                )}
                <span>Excel</span>
              </Button>
            </CardFooter>
          </Card>

          {/* Card 3: সকল গ্রুপ */}
          <Card className="flex flex-col justify-between">
            <CardHeader className="p-5 pb-3">
              <div className="flex items-center justify-between gap-2">
                <CardTitle className="text-base font-semibold text-foreground">
                  {locale === "en" ? "All Groups" : "সকল গ্রুপ"}
                </CardTitle>
                <Badge variant="secondary" className="font-mono tabular-nums">
                  {enToBnDigits(allGroups.length)} {locale === "en" ? "groups" : "টি গ্রুপ"}
                </Badge>
              </div>
              <CardDescription>
                {locale === "en" ? "Individual group rosters compiled into a single document or ZIP" : "প্রত্যেকটি গ্রুপের আনসার তালিকা একক নথিতে বা জিপ ফাইলে"}
              </CardDescription>
            </CardHeader>

            <CardFooter className="p-5 pt-2 flex items-center justify-end gap-2">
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
                  <Loader2 className="size-3.5 animate-spin" />
                ) : (
                  <FileText className="size-3.5 text-muted-foreground" />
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
                  <Loader2 className="size-3.5 animate-spin" />
                ) : (
                  <FileSpreadsheet className="size-3.5 text-muted-foreground" />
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
                  <Loader2 className="size-3.5 animate-spin" />
                ) : (
                  <Archive className="size-3.5 text-muted-foreground" />
                )}
                <span>ZIP</span>
              </Button>
            </CardFooter>
          </Card>

          {/* Card 4: একটি গ্রুপ (Full Comfortable Combobox Width in 2-Col Grid) */}
          <Card className="flex flex-col justify-between">
            <CardHeader className="p-5 pb-2">
              <div className="flex items-center justify-between gap-2">
                <CardTitle className="text-base font-semibold text-foreground">
                  {locale === "en" ? "Single Group" : "একটি গ্রুপ"}
                </CardTitle>
                <Badge variant="outline" className="font-normal">
                  {locale === "en" ? "Single Selection" : "একক নির্বাচন"}
                </Badge>
              </div>
              <CardDescription>
                {locale === "en" ? "Download roster for a specific group" : "নির্দিষ্ট গ্রুপের আনসার তালিকা সরাসরি ডাউনলোড করুন"}
              </CardDescription>
            </CardHeader>

            <CardFooter className="p-5 pt-2 flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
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
                            <Users className="size-3.5 text-muted-foreground shrink-0" />
                            <span className="font-medium text-foreground truncate">
                              {selectedGroup.leader?.name || selectedGroup.exportSlug || selectedGroup.groupName}
                            </span>
                            {selectedGroup.leader?.badgeNo && (
                              <Badge
                                variant="secondary"
                                className="font-mono tabular-nums text-xs px-1.5 py-0 shrink-0 font-normal"
                              >
                                {locale === "en"
                                  ? `Badge ${enToBnDigits(selectedGroup.leader.badgeNo)}`
                                  : `ব্যাজ ${enToBnDigits(selectedGroup.leader.badgeNo)}`}
                              </Badge>
                            )}
                          </span>
                        ) : (
                          <span className="text-muted-foreground flex items-center gap-1.5 truncate">
                            <Search className="size-3.5 text-muted-foreground/70 shrink-0" />
                            <span>{locale === "en" ? "Select group (leader or badge)..." : "গ্রুপ বাছুন (লিডার বা ব্যাজ)..."}</span>
                          </span>
                        )}
                        <ChevronsUpDown className="size-3.5 shrink-0 opacity-50 ml-1" />
                      </Button>
                    }
                  />
                  <PopoverContent
                    className="w-[--anchor-width] min-w-[300px] sm:min-w-[340px] p-0 border border-border bg-popover text-popover-foreground shadow-md rounded-lg"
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
                        placeholder={locale === "en" ? "Search by leader name or badge..." : "লিডারের নাম বা ব্যাজ দিয়ে খুঁজুন..."}
                        className="h-9 text-xs"
                      />
                      <CommandList className="max-h-60 overflow-y-auto">
                        <CommandEmpty className="py-4 text-center text-xs text-muted-foreground">
                          {locale === "en" ? "No groups found" : "কোনো গ্রুপ পাওয়া যায়নি"}
                        </CommandEmpty>
                        <CommandGroup>
                          {allGroups.map((g) => {
                            const isSelected = g.groupId === selectedGroupId;
                            const badgeBn = g.leader?.badgeNo ? enToBnDigits(g.leader.badgeNo) : "";
                            const badgeEn = g.leader?.badgeNo ? bnToEnDigits(g.leader.badgeNo) : "";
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
                                className="flex items-center justify-between py-2 px-2.5 cursor-pointer text-xs"
                              >
                                <div className="flex items-center gap-2 min-w-0 flex-1 mr-2">
                                  <Check
                                    className={cn(
                                      "size-3.5 shrink-0 text-primary",
                                      isSelected ? "opacity-100" : "opacity-0"
                                    )}
                                  />
                                  <span className="font-medium text-foreground truncate">
                                    {leaderName}
                                  </span>
                                  {g.leader?.badgeNo && (
                                    <Badge
                                      variant="secondary"
                                      className="font-mono tabular-nums text-xs px-1.5 py-0 shrink-0 font-normal"
                                    >
                                      {locale === "en" ? `Badge ${badgeBn}` : `ব্যাজ ${badgeBn}`}
                                    </Badge>
                                  )}
                                </div>
                                <span className="text-xs font-mono tabular-nums text-muted-foreground shrink-0">
                                  {enToBnDigits(g.totalMembers)} {locale === "en" ? "members" : "জন"}
                                </span>
                              </CommandItem>
                            );
                          })}
                        </CommandGroup>
                      </CommandList>
                    </Command>
                  </PopoverContent>
                </Popover>
              </div>

              <div className="flex items-center gap-2 shrink-0">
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
                    <Loader2 className="size-3.5 animate-spin" />
                  ) : (
                    <FileText className="size-3.5 text-muted-foreground" />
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
                    <Loader2 className="size-3.5 animate-spin" />
                  ) : (
                    <FileSpreadsheet className="size-3.5 text-muted-foreground" />
                  )}
                  <span>Excel</span>
                </Button>
              </div>
            </CardFooter>
          </Card>
        </div>
      </div>

      {/* Badge Audit & Sequence Statistics */}
      <BadgeAuditSection
        personnelBadges={personnelBadges}
        defaultPrefix={currentEvent.departmentBadgePrefix || "১৬/"}
      />

      {/* ④ আগের রিপোর্ট Section */}
      <div className="space-y-3 pt-2">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <History className="size-4 text-muted-foreground" />
            <h2 className="text-base font-semibold text-foreground">
              {locale === "en" ? "Report History" : "আগের রিপোর্ট"}
            </h2>
          </div>
          <Link
            href="/reports/history"
            className="text-xs text-primary hover:underline inline-flex items-center gap-1 font-medium"
          >
            <span>{locale === "en" ? "View all" : "সব দেখুন"}</span>
            <ArrowRight className="size-3" />
          </Link>
        </div>

        {recentRuns.length === 0 ? (
          <Card className="p-6 text-center text-xs text-muted-foreground border-dashed">
            {locale === "en" ? "No previous reports generated or archived yet." : "এখনো কোনো পূর্ববর্তী রিপোর্ট তৈরি বা সংরক্ষিত হয়নি।"}
          </Card>
        ) : (
          <div className="rounded-lg border border-border bg-card overflow-hidden shadow-none">
            <div className="overflow-x-auto">
              <Table>
                <TableHeader className="bg-muted/50">
                  <TableRow className="h-10 hover:bg-transparent">
                    <TableHead className="w-28 text-xs">{locale === "en" ? "Date & Time" : "তারিখ ও সময়"}</TableHead>
                    <TableHead className="w-28 text-xs">{locale === "en" ? "Type" : "ধরন"}</TableHead>
                    <TableHead className="text-xs">{locale === "en" ? "Event & Description" : "অনুষ্ঠান ও বিবরণ"}</TableHead>
                    <TableHead className="w-20 text-center text-xs">{locale === "en" ? "Personnel" : "আনসার"}</TableHead>
                    <TableHead className="w-32 text-xs">{locale === "en" ? "Created By" : "তৈরি করেছেন"}</TableHead>
                    <TableHead className="w-28 text-right text-xs">{locale === "en" ? "Download" : "ডাউনলোড"}</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {recentRuns.map((run) => {
                    const typeCfg = TYPE_CONFIG[run.reportType] || {
                      label: run.reportType,
                      badgeClass: "",
                    };
                    return (
                      <TableRow key={run.id} className="h-11 hover:bg-muted/30">
                        <TableCell className="text-xs font-mono tabular-nums text-muted-foreground whitespace-nowrap">
                          {new Date(run.createdAt).toLocaleString("bn-BD", {
                            month: "short",
                            day: "numeric",
                            hour: "2-digit",
                            minute: "2-digit",
                          })}
                        </TableCell>
                        <TableCell>
                          <Badge
                            variant="outline"
                            className={`text-xs font-medium ${typeCfg.badgeClass}`}
                          >
                            {typeCfg.label}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-xs">
                          <div className="font-semibold text-foreground line-clamp-1">
                            {run.eventName}
                          </div>
                          <div className="text-xs text-muted-foreground line-clamp-1">
                            {run.divisionName}
                          </div>
                        </TableCell>
                        <TableCell className="text-center font-mono font-medium text-xs tabular-nums">
                          {enToBnDigits(run.rowCount)}
                        </TableCell>
                        <TableCell className="text-xs text-muted-foreground">
                          <span className="line-clamp-1">
                            {run.creatorName ?? (locale === "en" ? "System" : "সিস্টেম")}
                          </span>
                        </TableCell>
                        <TableCell className="text-right whitespace-nowrap">
                          <Link
                            href={`/reports/history/${run.id}`}
                            className="text-xs text-primary hover:underline font-medium inline-flex items-center gap-0.5"
                          >
                            <span>{locale === "en" ? "Archived Copy" : "সংরক্ষিত কপি"}</span>
                            <ArrowRight className="size-3" />
                          </Link>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>
          </div>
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
