"use client";

import { useState, useEffect, useTransition, useMemo, useRef } from "react";
import {
  SlidingPill,
  useSlidingIndicator,
} from "@/components/ui/sliding-highlight";
import { SPRING_GLIDE } from "@/lib/motion";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  SpinnerIcon,
  ErrorCircleIcon,
  CheckIcon,
  DeleteIcon,
  ListOrderedIcon,
  ClipboardListIcon,
  UndoIcon,
  CloseIcon,
} from "@/lib/icons";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { useRangeSelection } from "@/hooks/use-range-selection";
import { SelectionHeaderMenu } from "@/components/shared/selection-header-menu";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { toast } from "sonner";

import { cn } from "@/lib/utils";
import { enToBnDigits } from "@/domain/reports/badge-type-mapper";
import { bnToEnDigits } from "@/domain/people/badge-sorter";
import {
  generateSmartBadgeSequence,
  parsePastedBadgeList,
} from "@/features/groups/services/express-checkin-service";
import {
  bulkAssignBadgesAction,
  clearGroupBadgesAction,
  getActiveOccupiedBadgesAction,
} from "@/features/groups/actions/express-checkin-actions";
import { bulkAssignPeopleBadgesAction } from "@/features/people/actions/people-actions";
import type { GroupReportRow } from "@/domain/reports/types";
import { useI18n } from "@/lib/i18n";

export interface BadgeAssignRow {
  personId: string;
  name: string;
  badgeNo?: string | null;
  membershipRole?: string;
}

export interface SmartBadgeAssignDialogProps {
  groupId?: string;
  rows: GroupReportRow[] | BadgeAssignRow[];
  open: boolean;
  onOpenChange: (open: boolean) => void;
  defaultPrefix?: string;
  onSuccess?: () => void;
}

export function SmartBadgeAssignDialog({
  groupId,
  rows,
  open,
  onOpenChange,
  defaultPrefix,
  onSuccess,
}: SmartBadgeAssignDialogProps) {
  // 1. Auto-detect prefix from existing member badges or provided defaultPrefix
  const detectedPrefix = useMemo(() => {
    if (defaultPrefix) return defaultPrefix;
    for (const r of rows) {
      if (r.badgeNo && r.badgeNo.trim()) {
        const match = r.badgeNo.trim().match(/^(.+?\/|\D+-?)/);
        if (match && match[0]) return match[0];
      }
    }
    return "১৬/";
  }, [rows, defaultPrefix]);

  const [activeTab, setActiveTab] = useState<"sequence" | "paste">("sequence");
  const { t, locale } = useI18n();
  const [prefix, setPrefix] = useState(detectedPrefix);
  const [startNumber, setStartNumber] = useState("1");
  const [skipNumbersInput, setSkipNumbersInput] = useState("");
  const [pastedText, setPastedText] = useState("");
  const [onlyUnassigned, setOnlyUnassigned] = useState(true);
  const [previewFilter, setPreviewFilter] = useState<"all" | "changes">("all");
  const {
    setContainer: setFilterContainer,
    activeRect: filterActiveRect,
    hasPositionedActive: filterActiveReady,
  } = useSlidingIndicator<"all" | "changes">(previewFilter, [open]);

  const [occupiedBadges, setOccupiedBadges] = useState<Set<string>>(new Set());
  const [isLoadingOccupied, setIsLoadingOccupied] = useState(false);
  const [isPending, startTransition] = useTransition();

  const [confirmClearOpen, setConfirmClearOpen] = useState(false);
  const [includeLeaderInClear, setIncludeLeaderInClear] = useState(false);
  const [isClearing, setIsClearing] = useState(false);

  const currentlyAssignedCount = useMemo(() => {
    return rows.filter((r) => r.badgeNo && r.badgeNo.trim()).length;
  }, [rows]);

  const isBengaliPrefix = useMemo(() => /[০-৯]/.test(prefix), [prefix]);

  // Compute highest badge numeric suffix for unassigned next-in-line suggestion
  const suggestedStartNumber = useMemo(() => {
    let max = 0;
    const prefixNorm = bnToEnDigits(prefix).toLowerCase();
    for (const r of rows) {
      if (!r.badgeNo || !r.badgeNo.trim()) continue;
      const bNorm = bnToEnDigits(r.badgeNo.trim()).toLowerCase();
      if (bNorm.startsWith(prefixNorm)) {
        const numPart = parseInt(bNorm.slice(prefixNorm.length), 10);
        if (!isNaN(numPart) && numPart > max) {
          max = numPart;
        }
      }
    }
    return max > 0 ? max + 1 : 1;
  }, [rows, prefix]);

  const shiftKeyRef = useRef(false);
  const allRowIds = useMemo(() => rows.map((r) => r.personId), [rows]);
  const rowSelection = useRangeSelection({ visibleIds: allRowIds });

  // Reset or initialize state when opening
  useEffect(() => {
    if (!open) return;
    setPrefix(detectedPrefix);

    const unassigned = rows.filter((r) => !r.badgeNo || !r.badgeNo.trim()).length;
    if (unassigned > 0 && suggestedStartNumber > 1) {
      setStartNumber(isBengaliPrefix ? enToBnDigits(suggestedStartNumber) : String(suggestedStartNumber));
    } else {
      setStartNumber(isBengaliPrefix ? "১" : "1");
    }

    setIsLoadingOccupied(true);
    getActiveOccupiedBadgesAction()
      .then((badges) => {
        setOccupiedBadges(new Set(badges));
      })
      .catch((err) => {
        console.error("Failed to load occupied badges", err);
      })
      .finally(() => {
        setIsLoadingOccupied(false);
      });
  }, [open, detectedPrefix, suggestedStartNumber, isBengaliPrefix, rows]);

  // Parse skip numbers supporting both Bengali (১৩, ১৭) and English digits
  const parsedSkipNumbers = useMemo(() => {
    return skipNumbersInput
      .split(/[,;\s]+/)
      .map((s) => s.trim())
      .filter(Boolean)
      .map((n) => Number(bnToEnDigits(n)))
      .filter((n) => !isNaN(n));
  }, [skipNumbersInput]);

  // Determine target members to receive badges.
  // When specific rows are selected in the preview table, scope allocation to them.
  const targetMembers = useMemo(() => {
    const base =
      rowSelection.selectedIds.length > 0
        ? rows.filter((r) => rowSelection.selectedSet.has(r.personId))
        : rows;
    if (onlyUnassigned) {
      return base.filter((r) => !r.badgeNo || !r.badgeNo.trim());
    }
    return base;
  }, [rows, onlyUnassigned, rowSelection.selectedIds.length, rowSelection.selectedSet]);

  // Exclude target group members' current badges from external collision check (Fix H-2)
  const externalOccupied = useMemo(() => {
    const targetBadgeSet = new Set(
      targetMembers
        .map((r) => r.badgeNo?.trim())
        .filter((b): b is string => Boolean(b))
        .map((b) => bnToEnDigits(b).toLowerCase())
    );

    const set = new Set<string>();
    for (const b of occupiedBadges) {
      const normalized = bnToEnDigits(b).toLowerCase();
      if (!targetBadgeSet.has(normalized)) {
        set.add(b);
      }
    }
    return set;
  }, [occupiedBadges, targetMembers]);

  // Generate badges based on active tab with robust Bengali digit handling (Fix H-1)
  const generatedBadges = useMemo(() => {
    const countNeeded = targetMembers.length;
    if (countNeeded === 0) return [];

    if (activeTab === "sequence") {
      const startNum = parseInt(bnToEnDigits(startNumber), 10) || 1;
      return generateSmartBadgeSequence({
        prefix,
        startNumber: startNum,
        count: countNeeded,
        skipNumbers: parsedSkipNumbers,
        occupiedBadges: externalOccupied,
      });
    } else {
      return parsePastedBadgeList(pastedText, externalOccupied).slice(0, countNeeded);
    }
  }, [
    activeTab,
    targetMembers.length,
    prefix,
    startNumber,
    parsedSkipNumbers,
    pastedText,
    externalOccupied,
  ]);

  // Live assignment preview mapping
  const assignmentPreview = useMemo(() => {
    const hasRowSelection = rowSelection.selectedIds.length > 0;
    let badgeIdx = 0;
    return rows.map((row) => {
      const inSelectedScope = !hasRowSelection || rowSelection.selectedSet.has(row.personId);
      const willAssign =
        inSelectedScope &&
        (onlyUnassigned ? !row.badgeNo || !row.badgeNo.trim() : true);

      if (willAssign && badgeIdx < generatedBadges.length) {
        const assignedBadge = generatedBadges[badgeIdx];
        badgeIdx++;
        return {
          personId: row.personId,
          name: row.name,
          role: row.membershipRole,
          currentBadge: row.badgeNo || null,
          newBadge: assignedBadge,
          status: (row.badgeNo === assignedBadge ? "unchanged" : "assigned") as
            | "assigned"
            | "unchanged"
            | "skipped",
        };
      }

      return {
        personId: row.personId,
        name: row.name,
        role: row.membershipRole,
        currentBadge: row.badgeNo || null,
        newBadge: row.badgeNo || null,
        status: "skipped" as const,
      };
    });
  }, [rows, onlyUnassigned, generatedBadges, rowSelection.selectedIds.length, rowSelection.selectedSet]);

  const assignmentsToSave = useMemo(() => {
    return assignmentPreview
      .filter((p) => p.status === "assigned" && p.newBadge)
      .map((p) => ({
        personId: p.personId,
        badgeNo: p.newBadge!,
      }));
  }, [assignmentPreview]);

  const unassignedCount = useMemo(() => {
    return rows.filter((r) => !r.badgeNo || !r.badgeNo.trim()).length;
  }, [rows]);

  // Filter preview rows if user opts for changes-only view
  const visiblePreviewRows = useMemo(() => {
    if (previewFilter === "changes") {
      return assignmentPreview.filter((p) => p.status === "assigned");
    }
    return assignmentPreview;
  }, [assignmentPreview, previewFilter]);

  const formatCount = (n: number) =>
    locale === "en" ? String(n) : enToBnDigits(n);

  const formattedSuggestedBadge = `${prefix}${
    isBengaliPrefix ? enToBnDigits(suggestedStartNumber) : suggestedStartNumber
  }`;

  const isSuggestedPresetActive =
    activeTab === "sequence" &&
    onlyUnassigned &&
    skipNumbersInput.trim() === "" &&
    (parseInt(bnToEnDigits(startNumber), 10) || 1) === suggestedStartNumber;

  // Quick 1-click Preset: Autofill unassigned
  const handleApplyQuickFillPreset = () => {
    setOnlyUnassigned(true);
    setActiveTab("sequence");
    setSkipNumbersInput("");
    setStartNumber(isBengaliPrefix ? enToBnDigits(suggestedStartNumber) : String(suggestedStartNumber));
    setPreviewFilter("changes");
    toast.info(
      locale === "en"
        ? `Suggested sequence activated for ${formatCount(unassignedCount)} unassigned Ansar`
        : `অনুপস্থিত ${enToBnDigits(unassignedCount)} জনের জন্য প্রস্তাবিত ক্রম সক্রিয় করা হয়েছে`
    );
  };

  const handleApply = () => {
    if (assignmentsToSave.length === 0) {
      toast.info(
        locale === "en"
          ? "No new badge allocations needed."
          : "কোনো নতুন ব্যাজ নম্বর বরাদ্দ করার প্রয়োজন নেই।"
      );
      return;
    }

    startTransition(async () => {
      const res = groupId
        ? await bulkAssignBadgesAction({
            groupId,
            assignments: assignmentsToSave,
          })
        : await bulkAssignPeopleBadgesAction({
            assignments: assignmentsToSave,
          });

      if (res.success) {
        toast.success(
          locale === "en"
            ? `Successfully saved badges for ${formatCount(res.data.count)} Ansar`
            : `${enToBnDigits(res.data.count)} জন আনসারের ব্যাজ নম্বর সফলভাবে সংরক্ষণ করা হয়েছে`
        );
        onSuccess?.();
        onOpenChange(false);
      } else {
        toast.error(res.error || (locale === "en" ? "Failed to save badges." : "ব্যাজ সংরক্ষণ করতে সমস্যা হয়েছে।"));
      }
    });
  };

  const handleClearBadges = async () => {
    if (!groupId) return;
    setIsClearing(true);
    try {
      const res = await clearGroupBadgesAction({
        groupId,
        includeLeader: includeLeaderInClear,
      });

      if (res.success) {
        toast.success(
          locale === "en"
            ? `Cleared badges for ${formatCount(res.data.count)} Ansar`
            : `${enToBnDigits(res.data.count)} জন আনসারের ব্যাজ নম্বর মুছে ফেলা হয়েছে`
        );
        setConfirmClearOpen(false);
        onSuccess?.();
        onOpenChange(false);
      } else {
        toast.error(res.error || (locale === "en" ? "Failed to clear badges." : "ব্যাজ নম্বর মুছতে সমস্যা হয়েছে।"));
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : (locale === "en" ? "Failed to clear badges." : "ব্যাজ নম্বর মুছতে সমস্যা হয়েছে।"));
    } finally {
      setIsClearing(false);
    }
  };

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="max-w-2xl sm:max-w-3xl max-h-[90vh] flex flex-col gap-0 p-0 overflow-hidden">
          {/* Authoritative Minimalist Header */}
          <DialogHeader className="px-6 py-4 border-b border-border bg-card shrink-0">
            <div className="flex items-start justify-between gap-4">
              <div className="space-y-0.5 min-w-0">
                <DialogTitle className="text-base sm:text-lg font-semibold text-foreground text-balance leading-snug">
                  {locale === "en" ? "Smart Badge Allocation" : "স্মার্ট ব্যাজ নম্বর বরাদ্দ"}
                </DialogTitle>
                <DialogDescription className="text-xs sm:text-[13px] text-muted-foreground text-pretty leading-relaxed">
                  {groupId
                    ? locale === "en"
                      ? "Allocate badges to group members using an automatic sequence or a pasted list."
                      : "গ্রুপের আনসারদের জন্য স্বয়ংক্রিয় ক্রমানুসারে বা তালিকা থেকে দ্রুত ব্যাজ বরাদ্দ করুন।"
                    : locale === "en"
                    ? "Allocate badges to selected Ansar using an automatic sequence or a pasted list."
                    : "নির্বাচিত আনসারদের জন্য স্বয়ংক্রিয় ক্রমানুসারে বা তালিকা থেকে দ্রুত ব্যাজ বরাদ্দ করুন।"}
                </DialogDescription>
              </div>

              <div className="shrink-0 flex items-center gap-2 pt-0.5">
                {isLoadingOccupied ? (
                  <span className="inline-flex items-center gap-1.5 rounded-md border border-border bg-muted/50 px-2.5 py-1 text-xs text-muted-foreground">
                    <SpinnerIcon className="h-3.5 w-3.5 animate-spin text-primary" />
                    <span>{locale === "en" ? "Validating..." : "যাচাই হচ্ছে..."}</span>
                  </span>
                ) : (
                  <div className="hidden sm:flex items-center gap-3 rounded-md border border-border/80 bg-muted/30 px-3 py-1.5 text-xs tabular-nums">
                    <span className="text-muted-foreground">
                      {locale === "en" ? "Total" : "মোট"}{" "}
                      <strong className="font-semibold text-foreground">
                        {formatCount(rows.length)}
                      </strong>
                    </span>
                    <span className="h-3 w-px bg-border" aria-hidden="true" />
                    <span className="inline-flex items-center gap-1.5 text-muted-foreground">
                      <span
                        className={cn(
                          "size-1.5 rounded-full shrink-0",
                          unassignedCount > 0 ? "bg-[var(--status-warning)]" : "bg-primary"
                        )}
                        aria-hidden="true"
                      />
                      <span>
                        {locale === "en" ? "Unassigned" : "ব্যাজবিহীন"}{" "}
                        <strong className="font-semibold text-foreground">
                          {formatCount(unassignedCount)}
                        </strong>
                      </span>
                    </span>
                  </div>
                )}
              </div>
            </div>
          </DialogHeader>

          {/* Modal Body */}
          <div className="flex-1 overflow-y-auto px-6 py-5 space-y-5 bg-card">
            {/* Unified Configuration Surface */}
            <div className="rounded-lg border border-border bg-muted/20 p-4 space-y-4">
              {/* Mode Tabs — Native Base UI TabsList with sliding TabsIndicator */}
              <Tabs
                value={activeTab}
                onValueChange={(v) => setActiveTab(v as "sequence" | "paste")}
                className="gap-4"
              >
                <TabsList className="grid grid-cols-2 w-full h-9">
                  <TabsTrigger value="sequence" className="gap-2 text-xs sm:text-[13px]">
                    <ListOrderedIcon className="size-3.5 shrink-0" />
                    <span className="truncate">
                      {locale === "en" ? "Auto Sequence" : "স্বয়ংক্রিয় ক্রম (Sequence)"}
                    </span>
                  </TabsTrigger>
                  <TabsTrigger value="paste" className="gap-2 text-xs sm:text-[13px]">
                    <ClipboardListIcon className="size-3.5 shrink-0" />
                    <span className="truncate">
                      {locale === "en" ? "Paste List" : "তালিকা পেস্ট (Paste List)"}
                    </span>
                  </TabsTrigger>
                </TabsList>

                {/* Quick 1-Click Preset Strip (Calm, integrated, non-cluttered) */}
                {unassignedCount > 0 && (
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 rounded-md border border-border/80 bg-card px-3.5 py-2.5">
                    <div className="space-y-0.5 min-w-0">
                      <div className="text-xs font-semibold text-foreground flex items-center gap-2 leading-normal">
                        <span
                          className="size-1.5 rounded-full bg-primary shrink-0"
                          aria-hidden="true"
                        />
                        <span className="tabular-nums">
                          {locale === "en"
                            ? `Auto Sequence for ${formatCount(unassignedCount)} Unassigned`
                            : `অনুপস্থিত ${enToBnDigits(unassignedCount)} জনের জন্য স্বয়ংক্রিয় ক্রম`}
                        </span>
                      </div>
                      <p className="text-xs text-muted-foreground leading-relaxed pl-3.5">
                        {locale === "en" ? (
                          <>
                            Fill unassigned rows in current order starting from{" "}
                            <span className="font-mono font-medium text-foreground tabular-nums">
                              {formattedSuggestedBadge}
                            </span>{" "}
                            (occupied badges skipped automatically).
                          </>
                        ) : (
                          <>
                            বর্তমান ক্রম অক্ষুণ্ণ রেখে{" "}
                            <span className="font-mono font-medium text-foreground tabular-nums">
                              {formattedSuggestedBadge}
                            </span>{" "}
                            থেকে পরবর্তী খালি ব্যাজ স্বয়ংক্রিয়ভাবে পূরণ করুন।
                          </>
                        )}
                      </p>
                    </div>
                    <Button
                      type="button"
                      size="xs"
                      variant={isSuggestedPresetActive ? "secondary" : "outline"}
                      onClick={handleApplyQuickFillPreset}
                      className="shrink-0 self-start sm:self-center gap-1.5"
                    >
                      {isSuggestedPresetActive ? (
                        <>
                          <CheckIcon className="size-3.5 text-primary" />
                          <span>
                            {locale === "en" ? "Suggested Active" : "প্রস্তাবিত ক্রম সক্রিয়"}
                          </span>
                        </>
                      ) : (
                        <>
                          <UndoIcon className="size-3 text-muted-foreground" />
                          <span>
                            {locale === "en" ? "Apply Suggested" : "প্রস্তাবিত ক্রম সক্রিয় করুন"}
                          </span>
                        </>
                      )}
                    </Button>
                  </div>
                )}

                {/* Sequence Tab */}
                <TabsContent value="sequence" className="mt-0">
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                    <div className="space-y-1.5">
                      <Label htmlFor="badge-prefix" className="text-xs font-medium text-foreground">
                        {locale === "en" ? "Badge Prefix" : "ব্যাজ প্রিফিক্স"}
                      </Label>
                      <Input
                        id="badge-prefix"
                        value={prefix}
                        onChange={(e) => setPrefix(e.target.value)}
                        placeholder="১৬/"
                        className="h-9 bg-card text-base sm:text-sm font-mono tabular-nums"
                      />
                      <p className="text-[11px] text-muted-foreground leading-relaxed">
                        {locale === "en" ? "e.g. 16/ or HQ-" : "যেমন: ১৬/ বা HQ-"}
                      </p>
                    </div>

                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <Label htmlFor="badge-start" className="text-xs font-medium text-foreground">
                          {locale === "en" ? "Start Number" : "শুরু নম্বর"}
                        </Label>
                        {suggestedStartNumber > 1 && (
                          <button
                            type="button"
                            onClick={() =>
                              setStartNumber(
                                isBengaliPrefix
                                  ? enToBnDigits(suggestedStartNumber)
                                  : String(suggestedStartNumber)
                              )
                            }
                            className="text-[11px] font-medium text-primary hover:underline tabular-nums rounded-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                          >
                            {locale === "en" ? "Suggested: " : "প্রস্তাবিত: "}
                            {isBengaliPrefix
                              ? enToBnDigits(suggestedStartNumber)
                              : suggestedStartNumber}
                          </button>
                        )}
                      </div>
                      <Input
                        id="badge-start"
                        value={startNumber}
                        onChange={(e) => setStartNumber(e.target.value)}
                        placeholder="১"
                        className="h-9 bg-card text-base sm:text-sm font-mono tabular-nums"
                      />
                      <p className="text-[11px] text-muted-foreground leading-relaxed">
                        {locale === "en" ? "Bengali or English digits" : "বাংলা বা ইংরেজি সংখ্যা"}
                      </p>
                    </div>

                    <div className="space-y-1.5">
                      <Label htmlFor="badge-skips" className="text-xs font-medium text-foreground">
                        {locale === "en" ? "Skip / Missing Numbers" : "অনুপস্থিত / বাদ পড়া নম্বর"}
                      </Label>
                      <Input
                        id="badge-skips"
                        value={skipNumbersInput}
                        onChange={(e) => setSkipNumbersInput(e.target.value)}
                        placeholder={locale === "en" ? "e.g. 13, 17" : "যেমন: ১৩, ১৭"}
                        className="h-9 bg-card text-base sm:text-sm font-mono tabular-nums"
                      />
                      <p className="text-[11px] text-muted-foreground leading-relaxed">
                        {locale === "en" ? "Separate with commas or spaces" : "কমা বা স্পেস দিয়ে লিখুন"}
                      </p>
                    </div>
                  </div>
                </TabsContent>

                {/* Paste Tab */}
                <TabsContent value="paste" className="mt-0 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <Label htmlFor="badge-paste-area" className="text-xs font-medium text-foreground">
                      {locale === "en" ? "Paste Badge Numbers List" : "ব্যাজ নম্বরের তালিকা পেস্ট করুন"}
                    </Label>
                    {pastedText.trim() && (
                      <div className="flex items-center gap-2">
                        <Badge variant="secondary" className="tabular-nums font-mono">
                          {locale === "en"
                            ? `${formatCount(generatedBadges.length)} detected`
                            : `শনাক্তকৃত ব্যাজ: ${enToBnDigits(generatedBadges.length)} টি`}
                        </Badge>
                        <button
                          type="button"
                          onClick={() => setPastedText("")}
                          className="text-[11px] font-medium text-muted-foreground hover:text-foreground transition-colors rounded-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                        >
                          {locale === "en" ? "Clear" : "মুছুন"}
                        </button>
                      </div>
                    )}
                  </div>
                  <Textarea
                    id="badge-paste-area"
                    value={pastedText}
                    onChange={(e) => setPastedText(e.target.value)}
                    placeholder={
                      locale === "en"
                        ? "16/1, 16/2, 16/3\nor separate with space/newline..."
                        : "১৬/১, ১৬/২, ১৬/৩\nঅথবা স্পেস/নতুন লাইনে লিখুন..."
                    }
                    className="h-24 sm:h-28 bg-card text-base sm:text-sm font-mono leading-relaxed resize-none"
                  />
                  <p className="text-[11px] text-muted-foreground leading-relaxed">
                    {locale === "en"
                      ? "Separate badges by comma, space, or newline. Duplicates and badges already in use are skipped automatically."
                      : "কমা, স্পেস বা নতুন লাইনে ব্যাজগুলো পেস্ট করুন। ডুপ্লিকেট ও অন্যের ব্যবহৃত ব্যাজ স্বয়ংক্রিয়ভাবে বাদ পড়বে।"}
                  </p>
                </TabsContent>
              </Tabs>

              {/* Integrated Option Footer */}
              <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-border/70">
                <div className="flex items-center gap-2.5">
                  <Checkbox
                    id="only-unassigned"
                    checked={onlyUnassigned}
                    onCheckedChange={(checked) => setOnlyUnassigned(Boolean(checked))}
                  />
                  <Label
                    htmlFor="only-unassigned"
                    className="text-xs font-medium text-foreground cursor-pointer select-none leading-normal"
                  >
                    {locale === "en"
                      ? "Assign badges only to unassigned Ansar"
                      : "শুধুমাত্র ব্যাজবিহীন আনসারদের নতুন ব্যাজ দিন"}
                  </Label>
                </div>

                {!onlyUnassigned && currentlyAssignedCount > 0 && (
                  <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-[var(--status-warning)]">
                    <ErrorCircleIcon className="size-3 shrink-0" />
                    <span>
                      {locale === "en"
                        ? "Existing badges may be replaced"
                        : "বিদ্যমান ব্যাজ পরিবর্তিত হতে পারে"}
                    </span>
                  </span>
                )}
              </div>
            </div>

            {/* Fused Allocation Preview Card (Toolbar + Table as One Surface) */}
            <div className="rounded-lg border border-border bg-card overflow-hidden">
              {/* Integrated Preview Toolbar */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 px-3.5 py-2.5 border-b border-border bg-muted/25">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs font-semibold text-foreground">
                    {locale === "en" ? "Allocation Preview" : "বরাদ্দ প্রিভিউ"}
                  </span>

                  <Badge
                    variant={assignmentsToSave.length > 0 ? "success" : "secondary"}
                    className="tabular-nums"
                  >
                    <span
                      className={cn(
                        "size-1.5 rounded-full shrink-0",
                        assignmentsToSave.length > 0 ? "bg-primary" : "bg-muted-foreground/60"
                      )}
                      aria-hidden="true"
                    />
                    <span>
                      {locale === "en"
                        ? `${formatCount(assignmentsToSave.length)} to assign`
                        : `${enToBnDigits(assignmentsToSave.length)} জন নতুন বরাদ্দ পাবেন`}
                    </span>
                  </Badge>

                  {rowSelection.selectedIds.length > 0 && (
                    <button
                      type="button"
                      onClick={rowSelection.clearAll}
                      aria-label={
                        locale === "en"
                          ? "Clear row selection filter"
                          : "নির্বাচিত সারির ফিল্টার মুছুন"
                      }
                      className="inline-flex items-center gap-1 rounded-[4px] bg-card border border-border px-2 py-0.5 text-[11px] font-medium text-foreground hover:bg-muted transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    >
                      <span className="tabular-nums">
                        {locale === "en"
                          ? `Scoped to ${formatCount(rowSelection.selectedIds.length)} selected`
                          : `${enToBnDigits(rowSelection.selectedIds.length)} জন নির্বাচিত`}
                      </span>
                      <CloseIcon className="size-3 text-muted-foreground" aria-hidden="true" />
                    </button>
                  )}

                  {generatedBadges.length < targetMembers.length && (
                    <Badge variant="warning" className="tabular-nums">
                      <ErrorCircleIcon className="size-3 shrink-0" />
                      <span>
                        {locale === "en"
                          ? `${formatCount(targetMembers.length - generatedBadges.length)} more needed`
                          : `আরও ${enToBnDigits(targetMembers.length - generatedBadges.length)} টি প্রয়োজন`}
                      </span>
                    </Badge>
                  )}
                </div>

                {/* Concentric Segmented Filter Control */}
                <div
                  ref={setFilterContainer}
                  role="group"
                  aria-label={locale === "en" ? "Filter preview rows" : "প্রিভিউ সারি ফিল্টার"}
                  className="relative inline-flex items-center rounded-md border border-border/80 bg-muted/70 p-0.5 self-start sm:self-auto"
                >
                  <SlidingPill
                    rect={filterActiveRect}
                    ready={filterActiveReady}
                    transition={SPRING_GLIDE}
                    className="rounded-[4px] bg-primary/15"
                  />
                  <button
                    data-sliding-key="all"
                    type="button"
                    aria-pressed={previewFilter === "all"}
                    onClick={() => setPreviewFilter("all")}
                    className={cn(
                      "relative z-10 inline-flex items-center gap-1.5 rounded-[4px] px-2.5 py-1 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                      previewFilter === "all"
                        ? "text-primary duration-150 delay-80"
                        : "text-muted-foreground hover:text-foreground duration-150 delay-0"
                    )}
                  >
                    <span>{locale === "en" ? "All Ansar" : "সকল আনসার"}</span>
                    <span
                      className={cn(
                        "tabular-nums font-mono text-[11px] transition-colors",
                        previewFilter === "all"
                          ? "text-primary/85 duration-150 delay-80"
                          : "text-muted-foreground duration-150 delay-0"
                      )}
                    >
                      {formatCount(rows.length)}
                    </span>
                  </button>
                  <button
                    data-sliding-key="changes"
                    type="button"
                    aria-pressed={previewFilter === "changes"}
                    onClick={() => setPreviewFilter("changes")}
                    className={cn(
                      "relative z-10 inline-flex items-center gap-1.5 rounded-[4px] px-2.5 py-1 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                      previewFilter === "changes"
                        ? "text-primary duration-150 delay-80"
                        : "text-muted-foreground hover:text-foreground duration-150 delay-0"
                    )}
                  >
                    <span>{locale === "en" ? "Changes Only" : "শুধু পরিবর্তন"}</span>
                    <span
                      className={cn(
                        "tabular-nums font-mono text-[11px] transition-colors",
                        previewFilter === "changes"
                          ? "text-primary/85 duration-150 delay-80"
                          : "text-muted-foreground duration-150 delay-0"
                      )}
                    >
                      {formatCount(assignmentsToSave.length)}
                    </span>
                  </button>
                </div>
              </div>

              {/* Preview Table */}
              <Table
                containerClassName="max-h-60 sm:max-h-72 overflow-y-auto"
                className="text-xs"
              >
                <TableHeader className="bg-muted/95 sticky top-0 z-10">
                  <TableRow className="h-8.5 hover:bg-muted/95">
                    <TableHead
                      className="w-14 p-0 text-center cursor-pointer select-none"
                      onClick={(e) => {
                        const target = e.target as HTMLElement;
                        if (
                          target.closest('[data-slot="checkbox"]') ||
                          target.closest("button") ||
                          target.closest('[role="menu"]') ||
                          target.closest('[data-slot="popover-content"]')
                        ) {
                          return;
                        }
                        rowSelection.toggleAllVisible();
                      }}
                    >
                      <div className="flex h-full w-full items-center justify-center">
                        <SelectionHeaderMenu
                          visibleIds={visiblePreviewRows.map((r) => r.personId)}
                          totalSelectedCount={rowSelection.selectedIds.length}
                          visibleSelectedCount={
                            visiblePreviewRows.filter((r) =>
                              rowSelection.selectedSet.has(r.personId)
                            ).length
                          }
                          allVisibleSelected={
                            visiblePreviewRows.length > 0 &&
                            visiblePreviewRows.every((r) =>
                              rowSelection.selectedSet.has(r.personId)
                            )
                          }
                          someVisibleSelected={
                            visiblePreviewRows.some((r) =>
                              rowSelection.selectedSet.has(r.personId)
                            ) &&
                            !visiblePreviewRows.every((r) =>
                              rowSelection.selectedSet.has(r.personId)
                            )
                          }
                          onToggleAllVisible={rowSelection.toggleAllVisible}
                          onSelectAllVisible={rowSelection.selectAllVisible}
                          onInvertVisible={rowSelection.invertVisible}
                          onClearAll={rowSelection.clearAll}
                          onApplyInterval={rowSelection.applyInterval}
                          locale={locale === "en" ? "en" : "bn"}
                          ariaLabel={
                            locale === "en"
                              ? "Select rows for badge assignment"
                              : "ব্যাজ বরাদ্দের জন্য সারি নির্বাচন করুন"
                          }
                        />
                      </div>
                    </TableHead>
                    <TableHead className="w-12 text-center font-semibold">
                      {locale === "en" ? "SL" : "ক্রমিক"}
                    </TableHead>
                    <TableHead className="font-semibold">
                      {locale === "en" ? "Ansar Name" : "আনসারের নাম"}
                    </TableHead>
                    <TableHead className="text-center font-semibold w-28">
                      {locale === "en" ? "Previous Badge" : "পূর্বের ব্যাজ"}
                    </TableHead>
                    <TableHead className="text-center font-semibold w-28">
                      {locale === "en" ? "New Badge" : "নতুন বরাদ্দ"}
                    </TableHead>
                    <TableHead className="text-right font-semibold w-28">
                      {locale === "en" ? "Status" : "স্ট্যাটাস"}
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody className="[&_tr:last-child_td]:border-b-0">
                  {visiblePreviewRows.length === 0 ? (
                    <TableRow className="hover:bg-transparent">
                      <TableCell colSpan={6} className="text-center py-8 px-4">
                        <div className="flex flex-col items-center justify-center gap-2 text-muted-foreground">
                          <p className="text-xs">
                            {locale === "en"
                              ? "No badge changes to display for the current settings."
                              : "বর্তমান সেটিংস অনুযায়ী কোনো পরিবর্তন প্রদর্শিত হওয়ার নেই।"}
                          </p>
                          {previewFilter === "changes" && rows.length > 0 && (
                            <Button
                              type="button"
                              variant="outline"
                              size="xs"
                              onClick={() => setPreviewFilter("all")}
                            >
                              {locale === "en" ? "Show all Ansar" : "সকল আনসার দেখুন"}
                            </Button>
                          )}
                        </div>
                      </TableCell>
                    </TableRow>
                  ) : (
                    visiblePreviewRows.map((item, idx) => {
                      const isRowSelected = rowSelection.selectedSet.has(item.personId);
                      const rowIndexInAll = rows.findIndex((r) => r.personId === item.personId);
                      const isReplacement =
                        item.status === "assigned" && Boolean(item.currentBadge);

                      return (
                        <TableRow
                          key={item.personId}
                          data-state={isRowSelected ? "selected" : undefined}
                          className={cn(
                            "h-9",
                            item.status !== "assigned" && "text-muted-foreground"
                          )}
                        >
                          <TableCell
                            className="w-14 p-0 text-center select-none cursor-pointer"
                            onClick={(e) => {
                              e.stopPropagation();
                              if ((e.target as HTMLElement).closest('[data-slot="checkbox"]')) {
                                return;
                              }
                              rowSelection.toggleRow(
                                item.personId,
                                rowIndexInAll >= 0 ? rowIndexInAll : idx,
                                e.shiftKey
                              );
                            }}
                            onPointerDown={(e) => {
                              shiftKeyRef.current = e.shiftKey;
                            }}
                            onKeyDown={(e) => {
                              shiftKeyRef.current = e.shiftKey;
                            }}
                          >
                            <div className="flex h-full w-full items-center justify-center">
                              <Checkbox
                                checked={isRowSelected}
                                onCheckedChange={() => {
                                  rowSelection.toggleRow(
                                    item.personId,
                                    rowIndexInAll >= 0 ? rowIndexInAll : idx,
                                    shiftKeyRef.current
                                  );
                                  shiftKeyRef.current = false;
                                }}
                                aria-label={
                                  locale === "en"
                                    ? `Select ${item.name}`
                                    : `${item.name} নির্বাচন করুন`
                                }
                              />
                            </div>
                          </TableCell>
                          <TableCell className="text-center font-mono tabular-nums text-muted-foreground text-xs">
                            {formatCount(idx + 1)}
                          </TableCell>
                          <TableCell
                            className={cn(
                              "font-medium leading-relaxed",
                              item.status === "assigned"
                                ? "text-foreground"
                                : "text-muted-foreground"
                            )}
                          >
                            {item.name}
                          </TableCell>
                          <TableCell className="text-center font-mono tabular-nums text-muted-foreground">
                            {item.currentBadge || "—"}
                          </TableCell>
                          <TableCell className="text-center font-mono tabular-nums">
                            {item.newBadge ? (
                              <span
                                className={cn(
                                  item.status === "assigned"
                                    ? isReplacement
                                      ? "text-[var(--status-warning)] font-semibold"
                                      : "text-primary font-semibold"
                                    : "text-muted-foreground"
                                )}
                              >
                                {item.newBadge}
                              </span>
                            ) : (
                              <span className="text-destructive font-sans font-normal">
                                {locale === "en" ? "Unassigned" : "অনির্ধারিত"}
                              </span>
                            )}
                          </TableCell>
                          <TableCell className="text-right">
                            {item.status === "assigned" ? (
                              isReplacement ? (
                                <Badge variant="warning">
                                  <span
                                    className="size-1.5 rounded-full bg-[var(--status-warning)] shrink-0"
                                    aria-hidden="true"
                                  />
                                  <span>{locale === "en" ? "Replaced" : "পরিবর্তিত"}</span>
                                </Badge>
                              ) : (
                                <Badge variant="success">
                                  <span
                                    className="size-1.5 rounded-full bg-primary shrink-0"
                                    aria-hidden="true"
                                  />
                                  <span>{locale === "en" ? "New Badge" : "নতুন বরাদ্দ"}</span>
                                </Badge>
                              )
                            ) : (
                              <Badge variant="secondary" className="text-muted-foreground">
                                <span
                                  className="size-1.5 rounded-full bg-muted-foreground/50 shrink-0"
                                  aria-hidden="true"
                                />
                                <span>{locale === "en" ? "Unchanged" : "অপরিবর্তিত"}</span>
                              </Badge>
                            )}
                          </TableCell>
                        </TableRow>
                      );
                    })
                  )}
                </TableBody>
              </Table>
            </div>
          </div>

          {/* Dialog Actions Footer */}
          <DialogFooter className="px-6 py-3.5 border-t border-border bg-muted/20 flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-between gap-2.5 shrink-0">
            <div className="flex items-center">
              {groupId && currentlyAssignedCount > 0 && (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => setConfirmClearOpen(true)}
                  disabled={isPending || isClearing}
                  className="h-9 text-xs text-destructive hover:bg-destructive/10 hover:text-destructive gap-1.5"
                >
                  <DeleteIcon className="size-3.5" />
                  <span>{locale === "en" ? "Clear All Badges" : "সকল ব্যাজ মুছুন"}</span>
                </Button>
              )}
            </div>

            <div className="flex items-center gap-2 sm:gap-2.5 justify-end">
              <Button
                type="button"
                variant="outline"
                onClick={() => onOpenChange(false)}
                disabled={isPending || isClearing}
                className="h-9 text-xs sm:text-sm"
              >
                {t.groupDetails.cancel}
              </Button>
              <Button
                type="button"
                onClick={handleApply}
                disabled={isPending || isClearing || assignmentsToSave.length === 0}
                className="h-9 text-xs sm:text-sm gap-1.5 tabular-nums"
              >
                {isPending ? (
                  <>
                    <SpinnerIcon className="size-3.5 animate-spin" />
                    {locale === "en" ? "Saving..." : "সংরক্ষণ হচ্ছে..."}
                  </>
                ) : (
                  <>
                    <CheckIcon className="size-4" strokeWidth={2} />
                    {assignmentsToSave.length > 0
                      ? locale === "en"
                        ? `Confirm Badges (${formatCount(assignmentsToSave.length)})`
                        : `${enToBnDigits(assignmentsToSave.length)} জনের ব্যাজ নিশ্চিত করুন`
                      : locale === "en"
                      ? "Confirm Allocation"
                      : "বরাদ্দ নিশ্চিত করুন"}
                  </>
                )}
              </Button>
            </div>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Clear Group Badges Confirmation Dialog */}
      {groupId && (
        <AlertDialog open={confirmClearOpen} onOpenChange={setConfirmClearOpen}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle className="text-base sm:text-lg">
                {locale === "en" ? "Clear all badges in this group?" : "গ্রুপের ব্যাজ নম্বর মুছবেন?"}
              </AlertDialogTitle>
              <AlertDialogDescription className="text-xs sm:text-sm space-y-3">
                <span>
                  {locale === "en"
                    ? "All badge numbers for this group will be cleared. A total of "
                    : "এই গ্রুপের আনসারদের ব্যাজ নম্বর মুছে ফেলা হবে। মোট "}
                  <strong className="font-semibold tabular-nums text-foreground">
                    {formatCount(currentlyAssignedCount)}
                  </strong>{" "}
                  {locale === "en"
                    ? "Ansar will have their badge numbers cleared."
                    : "জনের ব্যাজ নম্বর ফাঁকা হয়ে যাবে।"}
                </span>
                <span className="pt-2 flex items-center gap-2">
                  <Checkbox
                    id="smart-badge-include-leader"
                    checked={includeLeaderInClear}
                    onCheckedChange={(checked) => setIncludeLeaderInClear(Boolean(checked))}
                  />
                  <Label
                    htmlFor="smart-badge-include-leader"
                    className="text-xs font-normal text-foreground cursor-pointer select-none"
                  >
                    {locale === "en"
                      ? "Also clear leader and assistant leader badges"
                      : "লিডার ও সহকারী লিডারের ব্যাজ নম্বরও মুছুন"}
                  </Label>
                </span>
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel disabled={isClearing}>{t.groupDetails.cancel}</AlertDialogCancel>
              <AlertDialogAction
                onClick={(e) => {
                  e.preventDefault();
                  handleClearBadges();
                }}
                disabled={isClearing}
                className="bg-destructive text-destructive-foreground hover:bg-destructive/90 gap-1.5"
              >
                {isClearing ? (
                  <>
                    <SpinnerIcon className="size-3.5 animate-spin" />
                    {locale === "en" ? "Clearing..." : "মুছা হচ্ছে..."}
                  </>
                ) : locale === "en" ? (
                  "Yes, Clear Badges"
                ) : (
                  "হ্যাঁ, ব্যাজ মুছুন"
                )}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      )}
    </>
  );
}
