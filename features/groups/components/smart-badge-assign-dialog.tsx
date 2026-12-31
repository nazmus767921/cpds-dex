"use client";

import { useState, useEffect, useTransition, useMemo, useRef } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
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
import {
  Hash,
  Loader2,
  Sparkles,
  AlertCircle,
  Filter,
  Check,
  Trash2,
  ListOrdered,
  ClipboardList,
} from "lucide-react";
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

  // Quick 1-click Preset: Autofill unassigned
  const handleApplyQuickFillPreset = () => {
    setOnlyUnassigned(true);
    setActiveTab("sequence");
    setSkipNumbersInput("");
    setStartNumber(isBengaliPrefix ? enToBnDigits(suggestedStartNumber) : String(suggestedStartNumber));
    setPreviewFilter("changes");
    toast.info(
      locale === "en"
        ? `Suggested sequence activated for ${enToBnDigits(unassignedCount)} unassigned personnel`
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
            ? `Successfully saved badges for ${enToBnDigits(res.data.count)} personnel`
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
            ? `Cleared badges for ${enToBnDigits(res.data.count)} personnel`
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
      <DialogContent className="max-w-2xl sm:max-w-3xl max-h-[90vh] flex flex-col p-0 overflow-hidden">
        {/* Authoritative Minimalist Header */}
        <DialogHeader className="px-6 py-4 border-b bg-muted/20 shrink-0">
          <div className="flex items-center justify-between gap-3">
            <div>
              <DialogTitle className="text-base sm:text-lg font-bold text-foreground">
                {locale === "en" ? "Smart Badge Allocation" : "স্মার্ট ব্যাজ নম্বর বরাদ্দ"}
              </DialogTitle>
              <DialogDescription className="text-xs text-muted-foreground mt-0.5">
                {groupId
                  ? locale === "en"
                    ? "Quickly allocate badges to group members via automatic sequence or pasted list."
                    : "গ্রুপের আনসারদের জন্য স্বয়ংক্রিয় ক্রমানুসারে বা তালিকা থেকে দ্রুত ব্যাজ বরাদ্দ করুন।"
                  : locale === "en"
                  ? "Quickly allocate badges to selected personnel via automatic sequence or pasted list."
                  : "নির্বাচিত আনসারদের জন্য স্বয়ংক্রিয় ক্রমানুসারে বা তালিকা থেকে দ্রুত ব্যাজ বরাদ্দ করুন।"}
              </DialogDescription>
            </div>
            {isLoadingOccupied && (
              <span className="flex items-center gap-1.5 text-xs text-muted-foreground bg-muted px-2 py-1 rounded">
                <Loader2 className="h-3 w-3 animate-spin text-primary" />
                <span>{locale === "en" ? "Validating..." : "যাচাই হচ্ছে..."}</span>
              </span>
            )}
          </div>
        </DialogHeader>

        {/* Modal Body */}
        <div className="flex-1 overflow-y-auto px-6 py-4 space-y-4">
          {/* Quick 1-Click Action Preset (Shown when members need badges) */}
          {unassignedCount > 0 && (
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 p-3 rounded-lg border bg-muted/30">
              <div className="space-y-0.5">
                <div className="text-xs font-semibold text-foreground flex items-center gap-1.5">
                  <Sparkles className="h-3.5 w-3.5 text-primary" />
                  <span>
                    {locale === "en"
                      ? `Auto Sequence for ${enToBnDigits(unassignedCount)} Unassigned`
                      : `অনুপস্থিত ${enToBnDigits(unassignedCount)} জনের জন্য স্বয়ংক্রিয় ক্রম`}
                  </span>
                </div>
                <p className="text-xs text-muted-foreground leading-relaxed">
                  {locale === "en"
                    ? `Keep current order and automatically fill starting from next available (${prefix}${isBengaliPrefix ? enToBnDigits(suggestedStartNumber) : suggestedStartNumber}).`
                    : `বর্তমান ক্রম অক্ষুণ্ণ রেখে পরবর্তী খালি নম্বর (${prefix}${isBengaliPrefix ? enToBnDigits(suggestedStartNumber) : suggestedStartNumber} থেকে) স্বয়ংক্রিয়ভাবে পূরণ করুন।`}
                </p>
              </div>
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={handleApplyQuickFillPreset}
                className="h-8 text-xs shrink-0 font-medium border-primary/30 hover:bg-primary/5 hover:border-primary/50 text-primary gap-1"
              >
                <Sparkles className="h-3 w-3" />
                {locale === "en" ? "Apply Suggested Sequence" : "প্রস্তাবিত ক্রম সক্রিয় করুন"}
              </Button>
            </div>
          )}

          {/* Mode Tabs */}
          <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as "sequence" | "paste")}>
            <TabsList className="grid grid-cols-2 w-full p-1.5 pb-2 bg-muted/70 border border-border/70 rounded-lg mb-3 gap-1 h-auto group-data-horizontal/tabs:h-auto items-center">
              <TabsTrigger
                value="sequence"
                className={cn(
                  "h-8 w-full min-w-0 gap-1.5 sm:gap-2 text-xs sm:text-sm font-medium px-2.5 sm:px-3 rounded-md transition-[color,background-color,border-color] duration-150 normal-case tracking-normal inline-flex items-center justify-center",
                  activeTab === "sequence"
                    ? "bg-card text-foreground font-semibold border border-border"
                    : "text-muted-foreground/80 hover:text-foreground hover:bg-card/40 border border-transparent"
                )}
              >
                <ListOrdered
                  className={cn(
                    "h-4 w-4 shrink-0 transition-colors",
                    activeTab === "sequence" ? "text-primary" : "text-muted-foreground"
                  )}
                />
                <span className="truncate">
                  {locale === "en" ? "Auto Sequence" : "স্বয়ংক্রিয় ক্রম (Sequence)"}
                </span>
              </TabsTrigger>
              <TabsTrigger
                value="paste"
                className={cn(
                  "h-8 w-full min-w-0 gap-1.5 sm:gap-2 text-xs sm:text-sm font-medium px-2.5 sm:px-3 rounded-md transition-[color,background-color,border-color] duration-150 normal-case tracking-normal inline-flex items-center justify-center",
                  activeTab === "paste"
                    ? "bg-card text-foreground font-semibold border border-border"
                    : "text-muted-foreground/80 hover:text-foreground hover:bg-card/40 border border-transparent"
                )}
              >
                <ClipboardList
                  className={cn(
                    "h-4 w-4 shrink-0 transition-colors",
                    activeTab === "paste" ? "text-primary" : "text-muted-foreground"
                  )}
                />
                <span className="truncate">
                  {locale === "en" ? "Paste List" : "তালিকা পেস্ট (Paste List)"}
                </span>
              </TabsTrigger>
            </TabsList>

            {/* Sequence Tab */}
            <TabsContent value="sequence" className="space-y-3 pt-3">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="space-y-1.5">
                  <Label htmlFor="badge-prefix" className="text-xs font-semibold">
                    {locale === "en" ? "Badge Prefix" : "ব্যাজ প্রিফিক্স"}
                  </Label>
                  <Input
                    id="badge-prefix"
                    value={prefix}
                    onChange={(e) => setPrefix(e.target.value)}
                    placeholder="১৬/"
                    className="h-9 text-base sm:text-sm tabular-nums"
                  />
                  <p className="text-xs text-muted-foreground">
                    {locale === "en" ? "e.g. 16/ or HQ-" : "যেমন: ১৬/ বা HQ-"}
                  </p>
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <Label htmlFor="badge-start" className="text-xs font-semibold">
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
                        className="text-xs text-primary hover:underline tabular-nums"
                      >
                        {locale === "en" ? "Suggested: " : "প্রস্তাবিত: "}
                        {isBengaliPrefix ? enToBnDigits(suggestedStartNumber) : suggestedStartNumber}
                      </button>
                    )}
                  </div>
                  <Input
                    id="badge-start"
                    value={startNumber}
                    onChange={(e) => setStartNumber(e.target.value)}
                    placeholder="১"
                    className="h-9 text-base sm:text-sm tabular-nums"
                  />
                  <p className="text-xs text-muted-foreground">
                    {locale === "en" ? "Bengali or English numbers" : "বাংলা বা ইংরেজি সংখ্যা"}
                  </p>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="badge-skips" className="text-xs font-semibold">
                    {locale === "en" ? "Skip / Missing Numbers" : "অনুপস্থিত / বাদ পড়া নম্বর"}
                  </Label>
                  <Input
                    id="badge-skips"
                    value={skipNumbersInput}
                    onChange={(e) => setSkipNumbersInput(e.target.value)}
                    placeholder={locale === "en" ? "e.g. 13, 17" : "যেমন: ১৩, ১৭"}
                    className="h-9 text-base sm:text-sm tabular-nums"
                  />
                  <p className="text-xs text-muted-foreground">
                    {locale === "en" ? "Separate with commas or spaces" : "কমা বা স্পেস দিয়ে লিখুন"}
                  </p>
                </div>
              </div>
            </TabsContent>

            {/* Paste Tab */}
            <TabsContent value="paste" className="space-y-2 pt-3">
              <div className="flex items-center justify-between">
                <Label htmlFor="badge-paste-area" className="text-xs font-semibold">
                  {locale === "en" ? "Paste Badge Numbers List" : "ব্যাজ নম্বরের তালিকা পেস্ট করুন"}
                </Label>
                {pastedText.trim() && (
                  <Badge variant="outline" className="text-xs tabular-nums">
                    {locale === "en"
                      ? `Detected Badges: ${enToBnDigits(generatedBadges.length)}`
                      : `শনাক্তকৃত ব্যাজ: ${enToBnDigits(generatedBadges.length)} টি`}
                  </Badge>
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
                className="h-24 sm:h-28 text-base sm:text-sm font-mono leading-relaxed resize-none"
              />
              <p className="text-xs text-muted-foreground">
                {locale === "en"
                  ? "Paste badges separated by comma, space or newline. Duplicates and badges used by others are automatically skipped."
                  : "কমা, স্পেস বা নতুন লাইনে ব্যাজগুলো পেস্ট করুন। ডুপ্লিকেট ও অন্যের ব্যবহৃত ব্যাজ স্বয়ংক্রিয়ভাবে বাদ পড়বে।"}
              </p>
            </TabsContent>
          </Tabs>

          {/* Allocation Options */}
          <div className="flex items-center gap-2.5 pt-2 border-t">
            <Checkbox
              id="only-unassigned"
              checked={onlyUnassigned}
              onCheckedChange={(checked) => setOnlyUnassigned(Boolean(checked))}
            />
            <Label htmlFor="only-unassigned" className="text-xs font-medium cursor-pointer select-none">
              {locale === "en"
                ? "Assign badges only to unassigned personnel"
                : "শুধুমাত্র ব্যাজবিহীন আনসারদের নতুন ব্যাজ দিন"}
            </Label>
          </div>

          {/* Live Mapping Preview Section */}
          <div className="space-y-2.5 pt-1">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 rounded-lg border bg-muted/20 p-2 sm:px-3">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-semibold text-foreground">
                  {locale === "en" ? "Allocation Preview" : "বরাদ্দ প্রিভিউ"}
                </span>
                <span className="inline-flex items-center rounded-full bg-primary/10 px-2 py-0.5 text-xs font-semibold text-primary">
                  {locale === "en"
                    ? `${enToBnDigits(assignmentsToSave.length)} will receive new badges`
                    : `${enToBnDigits(assignmentsToSave.length)} জন নতুন বরাদ্দ পাবেন`}
                </span>
                {rowSelection.selectedIds.length > 0 && (
                  <button
                    type="button"
                    onClick={rowSelection.clearAll}
                    className="inline-flex items-center gap-1 rounded-full bg-muted border border-border px-2 py-0.5 text-xs font-medium text-foreground hover:bg-muted/80"
                  >
                    <span className="tabular-nums">
                      {locale === "en"
                        ? `Scoped to ${rowSelection.selectedIds.length} selected`
                        : `${enToBnDigits(rowSelection.selectedIds.length)} জন নির্বাচিত`}
                    </span>
                    <span aria-hidden="true" className="text-muted-foreground">×</span>
                  </button>
                )}
                {generatedBadges.length < targetMembers.length && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-[var(--status-warning-bg)] border border-[var(--status-warning-border)] px-2 py-0.5 text-xs font-medium text-[var(--status-warning)]">
                    <AlertCircle className="h-3 w-3 shrink-0" />
                    {locale === "en"
                      ? `${enToBnDigits(targetMembers.length - generatedBadges.length)} more needed`
                      : `আরও ${enToBnDigits(targetMembers.length - generatedBadges.length)} টি প্রয়োজন`}
                  </span>
                )}
              </div>

              {/* View Filter Segmented Controls */}
              <div className="inline-flex items-center rounded-lg border border-border bg-muted/80 p-1 text-xs">
                <button
                  type="button"
                  onClick={() => setPreviewFilter("all")}
                  className={`inline-flex items-center gap-1.5 rounded-sm px-2.5 py-1 text-xs font-medium transition-colors ${
                    previewFilter === "all"
                      ? "bg-card text-foreground border border-border"
                      : "text-muted-foreground hover:text-foreground border border-transparent"
                  }`}
                >
                  <span>{locale === "en" ? "All Personnel" : "সকল আনসার"}</span>
                  <span className="rounded-sm px-1.5 py-0 text-xs tabular-nums font-mono bg-muted text-muted-foreground">
                    {enToBnDigits(rows.length)}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewFilter("changes")}
                  className={`inline-flex items-center gap-1.5 rounded-sm px-2.5 py-1 text-xs font-medium transition-colors ${
                    previewFilter === "changes"
                      ? "bg-card text-foreground border border-border"
                      : "text-muted-foreground hover:text-foreground border border-transparent"
                  }`}
                >
                  <span>{locale === "en" ? "Changes Only" : "শুধু পরিবর্তন"}</span>
                  <span className="rounded-sm px-1.5 py-0 text-xs tabular-nums font-mono bg-muted text-muted-foreground">
                    {enToBnDigits(assignmentsToSave.length)}
                  </span>
                </button>
              </div>
            </div>

            {/* Preview Table with Expanded Height and Seniority Role */}
            <div className="border rounded-md max-h-60 sm:max-h-72 overflow-y-auto bg-card">
              <Table className="text-xs">
                <TableHeader className="bg-muted sticky top-0 z-10">
                  <TableRow className="h-8">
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
                      {locale === "en" ? "Personnel Name" : "আনসারের নাম"}
                    </TableHead>
                    <TableHead className="text-center font-semibold w-24">
                      {locale === "en" ? "Previous Badge" : "পূর্বের ব্যাজ"}
                    </TableHead>
                    <TableHead className="text-center font-semibold w-28">
                      {locale === "en" ? "New Badge" : "নতুন বরাদ্দ"}
                    </TableHead>
                    <TableHead className="text-right font-semibold w-24">
                      {locale === "en" ? "Status" : "স্ট্যাটাস"}
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {visiblePreviewRows.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={6} className="text-center py-6 text-muted-foreground text-xs">
                        {locale === "en" ? "No changes to display" : "কোনো পরিবর্তন প্রদর্শিত হওয়ার নেই"}
                      </TableCell>
                    </TableRow>
                  ) : (
                    visiblePreviewRows.map((item, idx) => {
                      const isRowSelected = rowSelection.selectedSet.has(item.personId);
                      const rowIndexInAll = rows.findIndex((r) => r.personId === item.personId);
                      return (
                      <TableRow
                        key={item.personId}
                        className={`h-8.5 hover:bg-muted/30 ${isRowSelected ? "bg-primary/8" : ""}`}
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
                              aria-label={`${item.name} নির্বাচন করুন`}
                            />
                          </div>
                        </TableCell>
                        <TableCell className="text-center font-mono tabular-nums text-muted-foreground text-xs">
                          {enToBnDigits(idx + 1)}
                        </TableCell>
                        <TableCell className="font-medium text-foreground">{item.name}</TableCell>
                        <TableCell className="text-center tabular-nums text-muted-foreground">
                          {item.currentBadge || "—"}
                        </TableCell>
                        <TableCell className="text-center tabular-nums font-semibold">
                          {item.newBadge ? (
                            <span className={item.status === "assigned" ? "text-primary font-bold" : "text-muted-foreground"}>
                              {item.newBadge}
                            </span>
                          ) : (
                            <span className="text-destructive font-normal">
                              {locale === "en" ? "Unassigned" : "অনির্ধারিত"}
                            </span>
                          )}
                        </TableCell>
                        <TableCell className="text-right">
                          {item.status === "assigned" ? (
                            <Badge
                              variant="outline"
                              className="bg-primary/10 text-primary border-primary/20 text-xs py-0 font-medium"
                            >
                              {locale === "en" ? "New Badge" : "নতুন বরাদ্দ"}
                            </Badge>
                          ) : (
                            <Badge
                              variant="secondary"
                              className="text-xs py-0 text-muted-foreground"
                            >
                              {locale === "en" ? "Unchanged" : "অপরিবর্তিত"}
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
        </div>

        {/* Dialog Actions Footer */}
        <DialogFooter className="px-6 py-3 border-t bg-muted/20 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2 shrink-0">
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
                <Trash2 className="h-3.5 w-3.5" />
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
              className="h-9 text-xs sm:text-sm gap-1.5"
            >
              {isPending ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  {locale === "en" ? "Saving..." : "সংরক্ষণ হচ্ছে..."}
                </>
              ) : (
                <>
                  <Hash className="h-3.5 w-3.5" />
                  {assignmentsToSave.length > 0
                    ? locale === "en"
                      ? `Confirm Badges for ${enToBnDigits(assignmentsToSave.length)}`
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
                {enToBnDigits(currentlyAssignedCount)}
              </strong>{" "}
              {locale === "en"
                ? "personnel will have their badge numbers cleared."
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
                {locale === "en" ? "Also clear leader and assistant leader badges" : "লিডার ও সহকারী লিডারের ব্যাজ নম্বরও মুছুন"}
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
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                {locale === "en" ? "Clearing..." : "মুছা হচ্ছে..."}
              </>
            ) : (
              locale === "en" ? "Yes, Clear Badges" : "হ্যাঁ, ব্যাজ মুছুন"
            )}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
    )}
  </>
  );
}
