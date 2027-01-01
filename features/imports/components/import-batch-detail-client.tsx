"use client";

import { useMemo, useRef, useState, useDeferredValue } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useVirtualizer } from "@tanstack/react-virtual";
import { AnimatePresence } from "motion/react";
import { toast } from "sonner";
import {
  SlidingPill,
  useSlidingIndicator,
} from "@/components/ui/sliding-highlight";
import { SPRING_GLIDE, SPRING_HOVER } from "@/lib/motion";

import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  ErrorCircleIcon,
  WarningIcon,
  ArrowLeftIcon,
  CheckCircleIcon,
  ColumnsIcon,
  EyeIcon,
  SpreadsheetIcon,
  InfoIcon,
  SpinnerIcon,
  AddCircleIcon,
  SearchIcon,
  MembersIcon,
  CloseIcon,
  CloseCircleIcon,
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
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import type {
  ImportBatchStatus,
  ImportRowValidationState,
} from "@/server/db/schema/imports";
import type { RowIssue } from "@/domain/imports/row-validator";
import { commitBatchAction, cancelBatchAction } from "../actions/import-actions";
import { useI18n } from "@/lib/i18n";
import { enToBnDigits } from "@/domain/reports/badge-type-mapper";
import { cn } from "@/lib/utils";

export interface ImportBatchDetailDTO {
  id: string;
  sourceFilename: string;
  status: ImportBatchStatus;
  columnMapping: Record<string, string | null> | null;
  totalRows: number;
  validRows: number;
  warningRows: number;
  invalidRows: number;
  duplicateRows: number;
  committedRows: number;
  createdAt: string;
  committedAt: string | null;
}

export interface ImportBatchRowDTO {
  id: string;
  rowNumber: number;
  validationState: ImportRowValidationState;
  mappedPayload: Record<string, string | null | undefined>;
  rawPayload: Record<string, string | null | undefined>;
  issues: RowIssue[];
  committedPersonId: string | null;
}

interface ImportBatchDetailClientProps {
  batch: ImportBatchDetailDTO;
  rows: ImportBatchRowDTO[];
  canManage: boolean;
}

type RowFilter = "all" | "valid" | "warning" | "issues" | "committed";

const VIRTUALIZE_THRESHOLD = 60;

export function ImportBatchDetailClient({
  batch,
  rows,
  canManage,
}: ImportBatchDetailClientProps) {
  const router = useRouter();
  const { t, locale } = useI18n();
  const isEn = locale === "en";

  const [filter, setFilter] = useState<RowFilter>("all");
  const {
    setContainer: setKpiContainer,
    activeKey: kpiActiveKey,
    activeRect: kpiActiveRect,
    hoverRect: kpiHoverRect,
    hasPositionedActive: kpiActiveReady,
    hasPositionedHover: kpiHoverReady,
    clearHover: clearKpiHover,
    getItemProps: getKpiItemProps,
  } = useSlidingIndicator<RowFilter>(filter);
  const [searchQuery, setSearchQuery] = useState("");
  const deferredSearch = useDeferredValue(searchQuery.trim().toLowerCase());

  const [isCommitting, setIsCommitting] = useState(false);
  const [isCancelling, setIsCancelling] = useState(false);
  const [cancelDialogOpen, setCancelDialogOpen] = useState(false);
  const [inspectedRow, setInspectedRow] = useState<ImportBatchRowDTO | null>(null);

  const scrollContainerRef = useRef<HTMLDivElement>(null);

  const fmtNum = (n: number) =>
    isEn ? n.toLocaleString("en-US") : enToBnDigits(n);

  const fmtPercent = (count: number) => {
    if (batch.totalRows <= 0) return isEn ? "0%" : "০%";
    const pct = Math.round((count / batch.totalRows) * 100);
    return isEn ? `${pct}%` : `${enToBnDigits(pct)}%`;
  };

  const fmtTimestamp = (iso: string) => {
    try {
      return new Date(iso).toLocaleString(isEn ? "en-GB" : "bn-BD", {
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      });
    } catch {
      return iso;
    }
  };

  const errorDuplicateCount = batch.invalidRows + batch.duplicateRows;
  const eligibleToCommitCount = useMemo(
    () =>
      rows.filter(
        (r) => r.validationState === "valid" || r.validationState === "warning"
      ).length,
    [rows]
  );

  const counts = useMemo(
    () => ({
      all: rows.length,
      valid: rows.filter((r) => r.validationState === "valid").length,
      warning: rows.filter((r) => r.validationState === "warning").length,
      issues: rows.filter(
        (r) => r.validationState === "invalid" || r.validationState === "duplicate"
      ).length,
      committed: rows.filter((r) => Boolean(r.committedPersonId)).length,
    }),
    [rows]
  );

  const filteredRows = useMemo(() => {
    return rows.filter((r) => {
      if (filter === "valid" && r.validationState !== "valid") return false;
      if (filter === "warning" && r.validationState !== "warning") return false;
      if (
        filter === "issues" &&
        r.validationState !== "invalid" &&
        r.validationState !== "duplicate"
      ) {
        return false;
      }
      if (filter === "committed" && !r.committedPersonId) return false;

      if (!deferredSearch) return true;

      const mapped = r.mappedPayload;
      const haystack = [
        String(r.rowNumber),
        mapped.name,
        mapped.ansar_id,
        mapped.phone,
        mapped.badge_no_original,
        mapped.code_no,
        mapped.father_name,
        mapped.designation_name,
        ...r.issues.map((i) => i.message_bn),
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();

      return haystack.includes(deferredSearch);
    });
  }, [rows, filter, deferredSearch]);

  const shouldVirtualize = filteredRows.length > VIRTUALIZE_THRESHOLD;

  const rowVirtualizer = useVirtualizer({
    count: shouldVirtualize ? filteredRows.length : 0,
    getScrollElement: () => scrollContainerRef.current,
    estimateSize: () => 44,
    overscan: 12,
  });

  const virtualRows = shouldVirtualize ? rowVirtualizer.getVirtualItems() : [];
  const totalSize = shouldVirtualize ? rowVirtualizer.getTotalSize() : 0;
  const paddingTop =
    shouldVirtualize && virtualRows.length > 0 ? (virtualRows[0]?.start ?? 0) : 0;
  const paddingBottom =
    shouldVirtualize && virtualRows.length > 0
      ? totalSize - (virtualRows[virtualRows.length - 1]?.end ?? 0)
      : 0;

  const activeMappingEntries = useMemo(() => {
    if (!batch.columnMapping) return [];
    return Object.entries(batch.columnMapping).filter(
      ([, col]) => typeof col === "string" && col.trim().length > 0
    ) as [string, string][];
  }, [batch.columnMapping]);

  const getFieldLabel = (key: string) => {
    switch (key) {
      case "name":
        return t.imports.previewColName;
      case "ansar_id":
        return t.imports.previewColAnsarId;
      case "code_no":
        return t.imports.fieldCodeNo;
      case "phone":
        return t.imports.previewColMobile;
      case "badge_no_original":
        return t.imports.previewColBadgeNo;
      case "father_name":
        return t.imports.fieldFatherName;
      case "mother_name":
        return t.imports.fieldMotherName;
      case "designation_name":
        return t.imports.fieldDesignation;
      default:
        return key;
    }
  };

  const handleCommit = async () => {
    if (isCommitting || eligibleToCommitCount === 0) return;
    setIsCommitting(true);
    try {
      const res = await commitBatchAction(batch.id);
      if (res.success && res.committedRows !== undefined) {
        toast.success(
          t.imports.commitSuccessToast.replace("{count}", fmtNum(res.committedRows))
        );
        router.refresh();
      } else {
        toast.error(res.error || t.imports.commitErrorToast);
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : t.imports.commitErrorToast);
    } finally {
      setIsCommitting(false);
    }
  };

  const handleCancelConfirm = async () => {
    setIsCancelling(true);
    try {
      const res = await cancelBatchAction(batch.id);
      if (res.success) {
        setCancelDialogOpen(false);
        toast.success(t.imports.cancelSuccessToast);
        router.refresh();
      } else {
        toast.error(res.error || t.imports.batchCancelError);
        setCancelDialogOpen(false);
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : t.imports.batchCancelError);
      setCancelDialogOpen(false);
    } finally {
      setIsCancelling(false);
    }
  };

  const renderBatchStatusBadge = (status: ImportBatchStatus) => {
    switch (status) {
      case "committed":
        return (
          <Badge variant="success">
            <span className="size-1.5 rounded-full bg-[var(--status-success-dot)]" aria-hidden="true" />
            {t.imports.statusCommitted}
          </Badge>
        );
      case "validated":
        return (
          <Badge variant="info">
            <span className="size-1.5 rounded-full bg-[var(--status-info-dot)]" aria-hidden="true" />
            {t.imports.statusValidated}
          </Badge>
        );
      case "staged":
        return (
          <Badge variant="outline">
            <span className="size-1.5 rounded-full bg-muted-foreground" aria-hidden="true" />
            {t.imports.statusStaged}
          </Badge>
        );
      case "cancelled":
        return (
          <Badge variant="secondary">
            <span className="size-1.5 rounded-full bg-muted-foreground" aria-hidden="true" />
            {t.imports.statusCancelled}
          </Badge>
        );
      case "failed":
        return (
          <Badge variant="destructive">
            <span className="size-1.5 rounded-full bg-[var(--status-danger-dot)]" aria-hidden="true" />
            {t.imports.statusFailed}
          </Badge>
        );
      default:
        return <Badge variant="outline">{status}</Badge>;
    }
  };

  const renderRowStateBadge = (state: ImportRowValidationState) => {
    switch (state) {
      case "valid":
        return (
          <Badge variant="success">
            <span className="size-1.5 rounded-full bg-[var(--status-success-dot)]" aria-hidden="true" />
            {t.imports.filterValid}
          </Badge>
        );
      case "warning":
        return (
          <Badge variant="warning">
            <span className="size-1.5 rounded-full bg-[var(--status-warning-dot)]" aria-hidden="true" />
            {t.imports.warningRowsMetric}
          </Badge>
        );
      case "duplicate":
        return (
          <Badge variant="destructive">
            <span className="size-1.5 rounded-full bg-[var(--status-danger-dot)]" aria-hidden="true" />
            {t.imports.duplicateRowsMetric}
          </Badge>
        );
      case "invalid":
        return (
          <Badge variant="destructive">
            <span className="size-1.5 rounded-full bg-[var(--status-danger-dot)]" aria-hidden="true" />
            {t.imports.invalidRowsMetric}
          </Badge>
        );
      default:
        return <Badge variant="outline">{state}</Badge>;
    }
  };

  const hasActiveFilters = filter !== "all" || searchQuery.trim().length > 0;

  const kpiItems: {
    key: RowFilter;
    label: string;
    value: number;
    dotVar?: string;
    valueClass: string;
  }[] = [
    {
      key: "all",
      label: t.imports.totalRowsMetric,
      value: batch.totalRows,
      valueClass: "text-foreground",
    },
    {
      key: "valid",
      label: t.imports.validRowsMetric,
      value: batch.validRows,
      dotVar: "var(--status-success-dot)",
      valueClass: "text-[var(--status-success)]",
    },
    {
      key: "warning",
      label: t.imports.warningRowsMetric,
      value: batch.warningRows,
      dotVar: "var(--status-warning-dot)",
      valueClass:
        batch.warningRows > 0
          ? "text-[var(--status-warning)]"
          : "text-muted-foreground",
    },
    {
      key: "issues",
      label: t.imports.errorDuplicateMetric,
      value: errorDuplicateCount,
      dotVar: "var(--status-danger-dot)",
      valueClass:
        errorDuplicateCount > 0
          ? "text-[var(--status-danger)]"
          : "text-muted-foreground",
    },
    {
      key: "committed",
      label: t.imports.committedPersonnelMetric,
      value: batch.committedRows,
      dotVar: "var(--primary)",
      valueClass:
        batch.committedRows > 0 ? "text-primary" : "text-muted-foreground",
    },
  ];

  const renderTableRow = (r: ImportBatchRowDTO) => {
    const mapped = r.mappedPayload;
    const issuesList = r.issues;
    const isErrorRow =
      r.validationState === "invalid" || r.validationState === "duplicate";
    const isWarningRow = r.validationState === "warning";

    return (
      <TableRow
        key={r.id}
        className={cn(
          isErrorRow && "bg-[var(--status-danger-bg)]/20 hover:bg-[var(--status-danger-bg)]/35",
          isWarningRow && "bg-[var(--status-warning-bg)]/20 hover:bg-[var(--status-warning-bg)]/35"
        )}
      >
        <TableCell className="text-right font-mono text-xs tabular-nums text-muted-foreground w-12">
          {fmtNum(r.rowNumber)}
        </TableCell>
        <TableCell className="w-28">{renderRowStateBadge(r.validationState)}</TableCell>
        <TableCell className="min-w-[160px]">
          <div className="flex flex-col min-w-0">
            <span className="font-medium text-sm text-foreground leading-snug truncate">
              {mapped.name || <span className="text-muted-foreground">—</span>}
            </span>
            {(mapped.designation_name || mapped.father_name) && (
              <span className="text-[11px] text-muted-foreground truncate leading-snug">
                {[mapped.designation_name, mapped.father_name]
                  .filter(Boolean)
                  .join(" · ")}
              </span>
            )}
          </div>
        </TableCell>
        <TableCell className="font-mono text-xs tabular-nums text-foreground">
          {mapped.ansar_id || <span className="text-muted-foreground">—</span>}
        </TableCell>
        <TableCell className="font-mono text-xs tabular-nums text-foreground">
          {mapped.phone || <span className="text-muted-foreground">—</span>}
        </TableCell>
        <TableCell className="font-mono text-xs tabular-nums text-foreground">
          {mapped.badge_no_original || (
            <span className="text-muted-foreground">—</span>
          )}
        </TableCell>
        <TableCell className="w-28">
          {r.committedPersonId ? (
            <Badge variant="success">
              <span className="size-1.5 rounded-full bg-[var(--status-success-dot)]" aria-hidden="true" />
              {t.imports.savedBadge}
            </Badge>
          ) : (
            <span className="text-xs text-muted-foreground">
              {t.imports.notSavedBadge}
            </span>
          )}
        </TableCell>
        <TableCell className="text-xs min-w-[200px]">
          {issuesList.length > 0 ? (
            <ul className="space-y-0.5">
              {issuesList.map((issue, idx) => (
                <li
                  key={idx}
                  className={cn(
                    "flex items-start gap-1.5 leading-snug",
                    issue.severity === "warning"
                      ? "text-[var(--status-warning)]"
                      : "text-[var(--status-danger)]"
                  )}
                >
                  {issue.severity === "warning" ? (
                    <WarningIcon className="size-3.5 shrink-0 mt-0.5" aria-hidden="true" />
                  ) : (
                    <ErrorCircleIcon className="size-3.5 shrink-0 mt-0.5" aria-hidden="true" />
                  )}
                  <span>{issue.message_bn}</span>
                </li>
              ))}
            </ul>
          ) : (
            <span className="text-[var(--status-success)] inline-flex items-center gap-1.5 font-medium">
              <CheckCircleIcon className="size-3.5 shrink-0" aria-hidden="true" />
              {t.imports.validDataBadge}
            </span>
          )}
        </TableCell>
        <TableCell className="w-12 text-center">
          <Button
            type="button"
            variant="ghost"
            size="icon-xs"
            onClick={() => setInspectedRow(r)}
            aria-label={`${t.imports.inspectRowAction} #${r.rowNumber}`}
            title={t.imports.inspectRowAction}
          >
            <EyeIcon className="size-3.5" />
          </Button>
        </TableCell>
      </TableRow>
    );
  };

  return (
    <div className="space-y-4 pb-8">
      <div className="command-sheet">
        {/* 1. Unified Command-Sheet Header */}
        <div className="command-sheet-header gap-3">
          <div className="flex items-start sm:items-center gap-2.5 min-w-0 flex-1">
            <Link
              href="/imports"
              className={cn(
                buttonVariants({ variant: "outline", size: "sm" }),
                "shrink-0 gap-1.5"
              )}
              aria-label={t.imports.backToHistory}
            >
              <ArrowLeftIcon className="size-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">{t.imports.backToHistory}</span>
            </Link>

            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2 min-w-0">
                <SpreadsheetIcon
                  className="size-4 text-primary shrink-0"
                  aria-hidden="true"
                />
                <h1
                  className="text-base sm:text-[17px] font-semibold text-foreground leading-snug truncate max-w-full sm:max-w-lg"
                  title={batch.sourceFilename}
                >
                  {batch.sourceFilename}
                </h1>
                {renderBatchStatusBadge(batch.status)}
              </div>
              <p className="text-xs text-muted-foreground mt-0.5 font-mono tabular-nums flex flex-wrap items-center gap-x-2 gap-y-0.5">
                <span>
                  {t.imports.uploadedAt} {fmtTimestamp(batch.createdAt)}
                </span>
                {batch.committedAt && (
                  <>
                    <span className="text-border" aria-hidden="true">
                      ·
                    </span>
                    <span className="text-[var(--status-success)]">
                      {t.imports.committedAt} {fmtTimestamp(batch.committedAt)}
                    </span>
                  </>
                )}
              </p>
            </div>
          </div>

          {/* Contextual Workflow Actions */}
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {batch.status === "validated" && canManage && (
              <>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setCancelDialogOpen(true)}
                  disabled={isCommitting || isCancelling}
                  className="gap-1.5 text-muted-foreground hover:text-destructive hover:border-destructive/40"
                >
                  <CloseCircleIcon className="size-3.5" aria-hidden="true" />
                  {t.imports.cancelImportBtn}
                </Button>
                <Button
                  type="button"
                  variant="default"
                  size="sm"
                  onClick={handleCommit}
                  disabled={isCommitting || isCancelling || eligibleToCommitCount === 0}
                  className="gap-1.5"
                >
                  {isCommitting ? (
                    <>
                      <SpinnerIcon className="size-3.5 animate-spin" aria-hidden="true" />
                      {t.imports.savingCommit}
                    </>
                  ) : (
                    <>
                      <CheckCircleIcon className="size-3.5" aria-hidden="true" />
                      {t.imports.commitActionBtn.replace(
                        "{count}",
                        fmtNum(eligibleToCommitCount)
                      )}
                    </>
                  )}
                </Button>
              </>
            )}

            {batch.status === "committed" && (
              <>
                <Link
                  href="/people"
                  className={cn(
                    buttonVariants({ variant: "outline", size: "sm" }),
                    "gap-1.5"
                  )}
                >
                  <MembersIcon className="size-3.5" aria-hidden="true" />
                  {t.imports.goToPeopleList}
                </Link>
                {canManage && (
                  <Link
                    href="/imports/new"
                    className={cn(
                      buttonVariants({ variant: "default", size: "sm" }),
                      "gap-1.5"
                    )}
                  >
                    <AddCircleIcon className="size-3.5" aria-hidden="true" />
                    {t.imports.newImport}
                  </Link>
                )}
              </>
            )}

            {(batch.status === "cancelled" ||
              batch.status === "failed" ||
              batch.status === "staged") &&
              canManage && (
                <Link
                  href="/imports/new"
                  className={cn(
                    buttonVariants({ variant: "default", size: "sm" }),
                    "gap-1.5"
                  )}
                >
                  <AddCircleIcon className="size-3.5" aria-hidden="true" />
                  {t.imports.newImport}
                </Link>
              )}
          </div>
        </div>

        {/* 2. Fused 5-Column Interactive KPI Strip */}
        <div
          ref={setKpiContainer}
          className="relative grid grid-cols-2 sm:grid-cols-5 border-b border-border divide-y sm:divide-y-0 sm:divide-x divide-border bg-card"
          role="group"
          aria-label={t.imports.batchAllRowsTitle.replace(
            "{count}",
            fmtNum(rows.length)
          )}
          onPointerLeave={clearKpiHover}
        >
          <AnimatePresence>
            {kpiHoverRect && (
              <SlidingPill
                rect={kpiHoverRect}
                ready={kpiHoverReady}
                transition={SPRING_HOVER}
                className="bg-muted/35"
              />
            )}
          </AnimatePresence>

          <SlidingPill
            rect={kpiActiveRect}
            ready={kpiActiveReady}
            transition={SPRING_GLIDE}
            className="bg-muted/55 border-b-2 border-primary"
          />

          {kpiItems.map((item) => {
            const isActive = kpiActiveKey === item.key;
            const itemProps = getKpiItemProps(item.key, {
              optimistic: false,
            });
            return (
              <button
                key={item.key}
                data-sliding-key={item.key}
                type="button"
                onPointerEnter={itemProps.onPointerEnter}
                onFocus={itemProps.onFocus}
                onClick={() =>
                  setFilter((prev) => (prev === item.key ? "all" : item.key))
                }
                aria-pressed={isActive}
                className="relative z-10 flex flex-col items-start justify-between px-3.5 py-3 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
              >
                <span className="text-xs text-muted-foreground font-medium inline-flex items-center gap-1.5 leading-snug">
                  {item.dotVar && (
                    <span
                      className="size-1.5 rounded-full shrink-0"
                      style={{ backgroundColor: item.dotVar }}
                      aria-hidden="true"
                    />
                  )}
                  {item.label}
                </span>
                <div className="flex items-baseline gap-2 mt-1.5">
                  <span
                    className={cn(
                      "text-2xl font-semibold font-mono tabular-nums leading-none",
                      item.valueClass
                    )}
                  >
                    {fmtNum(item.value)}
                  </span>
                  {item.key !== "all" && batch.totalRows > 0 && (
                    <span className="text-[11px] font-mono tabular-nums text-muted-foreground">
                      {fmtPercent(item.value)}
                    </span>
                  )}
                </div>
              </button>
            );
          })}
        </div>

        {/* 3. Contextual Operational Notice for Validated Batches */}
        {batch.status === "validated" && (
          <div
            className={cn(
              "flex items-center gap-2.5 border-b border-border px-3.5 py-2 text-xs",
              eligibleToCommitCount > 0
                ? "bg-[var(--status-info-bg)]/50 text-[var(--status-info)]"
                : "bg-[var(--status-warning-bg)]/50 text-[var(--status-warning)]"
            )}
          >
            {eligibleToCommitCount > 0 ? (
              <InfoIcon className="size-3.5 shrink-0" aria-hidden="true" />
            ) : (
              <WarningIcon className="size-3.5 shrink-0" aria-hidden="true" />
            )}
            <span className="font-medium leading-snug">
              {eligibleToCommitCount > 0
                ? t.imports.readyToCommitBanner.replace(
                    "{count}",
                    fmtNum(eligibleToCommitCount)
                  )
                : t.imports.noEligibleRowsBanner}
            </span>
          </div>
        )}

        {/* 4. Integrated Filter & SearchIcon Toolbar */}
        <div className="command-sheet-toolbar gap-2">
          <div
            className="flex flex-wrap items-center gap-1"
            role="tablist"
            aria-label={t.imports.previewColStatus}
          >
            {(
              [
                { key: "all", label: t.imports.filterAll, count: counts.all },
                { key: "valid", label: t.imports.filterValid, count: counts.valid },
                {
                  key: "warning",
                  label: t.imports.filterWarnings,
                  count: counts.warning,
                },
                {
                  key: "issues",
                  label: t.imports.filterIssues,
                  count: counts.issues,
                },
                {
                  key: "committed",
                  label: t.imports.filterCommitted,
                  count: counts.committed,
                },
              ] as const
            ).map((tab) => {
              const active = filter === tab.key;
              return (
                <Button
                  key={tab.key}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  variant={active ? "secondary" : "ghost"}
                  size="xs"
                  onClick={() => setFilter(tab.key)}
                  className={cn(
                    "gap-1.5 font-medium",
                    active && "border border-border bg-card text-foreground"
                  )}
                >
                  <span>{tab.label}</span>
                  <span className="font-mono tabular-nums text-[11px] text-muted-foreground">
                    {fmtNum(tab.count)}
                  </span>
                </Button>
              );
            })}
          </div>

          <div className="flex items-center gap-2 w-full sm:w-auto">
            {activeMappingEntries.length > 0 && (
              <Popover>
                <PopoverTrigger
                  render={
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      className="h-8 gap-1.5 shrink-0"
                    />
                  }
                >
                  <ColumnsIcon className="size-3.5 text-muted-foreground" aria-hidden="true" />
                  <span className="hidden md:inline">{t.imports.columnMappingBtn}</span>
                </PopoverTrigger>
                <PopoverContent align="end" className="w-72 p-3">
                  <div className="text-xs font-semibold text-foreground pb-2 mb-2 border-b border-border">
                    {t.imports.columnMappingTitle}
                  </div>
                  <dl className="space-y-1.5 text-xs">
                    {activeMappingEntries.map(([field, column]) => (
                      <div
                        key={field}
                        className="flex items-center justify-between gap-2"
                      >
                        <dt className="text-muted-foreground truncate">
                          {getFieldLabel(field)}
                        </dt>
                        <dd className="font-mono text-[11px] bg-muted px-1.5 py-0.5 rounded-[4px] border border-border/60 text-foreground truncate max-w-[140px]">
                          {column}
                        </dd>
                      </div>
                    ))}
                  </dl>
                </PopoverContent>
              </Popover>
            )}

            <div className="relative flex-1 sm:w-64">
              <SearchIcon
                className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 size-3.5 text-muted-foreground"
                aria-hidden="true"
              />
              <Input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={t.imports.searchRowsPlaceholder}
                aria-label={t.imports.searchRowsPlaceholder}
                className="h-8 pl-8 pr-7 text-base sm:text-sm bg-card"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery("")}
                  aria-label={t.imports.clearFiltersBtn}
                  className="absolute right-1.5 top-1/2 -translate-y-1/2 p-1 rounded-sm text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <CloseIcon className="size-3.5" aria-hidden="true" />
                </button>
              )}
            </div>
          </div>
        </div>

        {/* 5. Edge-to-Edge Hairline Data Grid */}
        <div
          ref={scrollContainerRef}
          className={cn(
            "w-full overflow-x-auto",
            shouldVirtualize && "max-h-[540px] overflow-y-auto overscroll-contain"
          )}
        >
          <Table>
            <TableHeader
              className={cn(
                shouldVirtualize && "sticky top-0 z-10 bg-muted/95"
              )}
            >
              <TableRow className="hover:bg-transparent">
                <TableHead className="w-12 text-right">#</TableHead>
                <TableHead className="w-28">{t.imports.previewColStatus}</TableHead>
                <TableHead>{t.imports.previewColName}</TableHead>
                <TableHead>{t.imports.previewColAnsarId}</TableHead>
                <TableHead>{t.imports.previewColMobile}</TableHead>
                <TableHead>{t.imports.previewColBadgeNo}</TableHead>
                <TableHead className="w-28">{t.imports.commitStatusCol}</TableHead>
                <TableHead>{t.imports.previewColIssues}</TableHead>
                <TableHead className="w-12 text-center">
                  <span className="sr-only">{t.common.actions}</span>
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredRows.length === 0 ? (
                <TableRow className="hover:bg-transparent border-0">
                  <TableCell
                    colSpan={9}
                    className="border-0 py-10 text-center text-sm text-muted-foreground"
                  >
                    <div className="flex flex-col items-center justify-center gap-2.5">
                      <p>{t.imports.noRowsInFilter}</p>
                      {hasActiveFilters && (
                        <Button
                          type="button"
                          variant="outline"
                          size="xs"
                          onClick={() => {
                            setFilter("all");
                            setSearchQuery("");
                          }}
                        >
                          {t.imports.clearFiltersBtn}
                        </Button>
                      )}
                    </div>
                  </TableCell>
                </TableRow>
              ) : shouldVirtualize ? (
                <>
                  {paddingTop > 0 && (
                    <TableRow className="hover:bg-transparent border-0">
                      <TableCell
                        colSpan={9}
                        style={{ height: `${paddingTop}px` }}
                        className="p-0 border-0"
                      />
                    </TableRow>
                  )}
                  {virtualRows.map((virtualRow) => {
                    const row = filteredRows[virtualRow.index];
                    return row ? renderTableRow(row) : null;
                  })}
                  {paddingBottom > 0 && (
                    <TableRow className="hover:bg-transparent border-0">
                      <TableCell
                        colSpan={9}
                        style={{ height: `${paddingBottom}px` }}
                        className="p-0 border-0"
                      />
                    </TableRow>
                  )}
                </>
              ) : (
                filteredRows.map((r) => renderTableRow(r))
              )}
            </TableBody>
          </Table>
        </div>

        {/* 6. Unified Command-Sheet Footer */}
        <div className="command-sheet-footer font-mono tabular-nums">
          <span>
            {t.imports.showingRowsFooter
              .replace("{shown}", fmtNum(filteredRows.length))
              .replace("{total}", fmtNum(rows.length))}
          </span>
          <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5">
            <span className="text-[var(--status-success)]">
              {t.imports.filterValid}: {fmtNum(batch.validRows)}
            </span>
            {batch.warningRows > 0 && (
              <span className="text-[var(--status-warning)]">
                {t.imports.warningRowsMetric}: {fmtNum(batch.warningRows)}
              </span>
            )}
            {errorDuplicateCount > 0 && (
              <span className="text-[var(--status-danger)]">
                {t.imports.errorDuplicateMetric}: {fmtNum(errorDuplicateCount)}
              </span>
            )}
            <span className="text-primary">
              {t.imports.colCommittedRows}: {fmtNum(batch.committedRows)}
            </span>
          </div>
        </div>
      </div>

      {/* Cancel Batch Confirmation Dialog */}
      <AlertDialog open={cancelDialogOpen} onOpenChange={setCancelDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t.imports.cancelModalTitle}</AlertDialogTitle>
            <AlertDialogDescription>
              {t.imports.cancelModalDesc}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="gap-2 sm:gap-2.5 pt-2">
            <AlertDialogCancel disabled={isCancelling}>
              {t.imports.cancelModalBack}
            </AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              onClick={handleCancelConfirm}
              disabled={isCancelling}
            >
              {isCancelling ? t.imports.cancellingState : t.imports.cancelModalConfirm}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Row Detail Inspection Dialog */}
      <Dialog
        open={Boolean(inspectedRow)}
        onOpenChange={(open) => {
          if (!open) setInspectedRow(null);
        }}
      >
        <DialogContent className="sm:max-w-xl" showCloseButton={false}>
          {inspectedRow && (
            <>
              <DialogHeader>
                <div className="flex items-center justify-between gap-2">
                  <DialogTitle className="text-base font-semibold">
                    {t.imports.rowDetailTitle.replace(
                      "{row}",
                      fmtNum(inspectedRow.rowNumber)
                    )}
                  </DialogTitle>
                  {renderRowStateBadge(inspectedRow.validationState)}
                </div>
                <DialogDescription className="text-xs">
                  {batch.sourceFilename}
                </DialogDescription>
              </DialogHeader>

              <div className="space-y-4 max-h-[60vh] overflow-y-auto overscroll-contain pr-1">
                {/* Mapped Fields */}
                <div>
                  <h3 className="text-xs font-semibold text-foreground mb-2">
                    {t.imports.rowDetailMappedSection}
                  </h3>
                  <dl className="grid grid-cols-2 gap-x-4 gap-y-2 rounded-md border border-border bg-muted/25 p-3 text-xs">
                    {(
                      [
                        "name",
                        "ansar_id",
                        "phone",
                        "badge_no_original",
                        "code_no",
                        "designation_name",
                        "father_name",
                        "mother_name",
                      ] as const
                    ).map((field) => {
                      const val = inspectedRow.mappedPayload[field];
                      const isMono =
                        field === "ansar_id" ||
                        field === "phone" ||
                        field === "badge_no_original" ||
                        field === "code_no";
                      return (
                        <div key={field} className="min-w-0">
                          <dt className="text-muted-foreground text-[11px]">
                            {getFieldLabel(field)}
                          </dt>
                          <dd
                            className={cn(
                              "font-medium text-foreground mt-0.5 break-words",
                              isMono && "font-mono tabular-nums"
                            )}
                          >
                            {val && String(val).trim() ? (
                              String(val)
                            ) : (
                              <span className="text-muted-foreground">—</span>
                            )}
                          </dd>
                        </div>
                      );
                    })}
                  </dl>
                </div>

                {/* Validation Remarks */}
                <div>
                  <h3 className="text-xs font-semibold text-foreground mb-2">
                    {t.imports.rowDetailIssuesSection}
                  </h3>
                  {inspectedRow.issues.length > 0 ? (
                    <ul className="space-y-1.5 rounded-md border border-border bg-card p-3 text-xs">
                      {inspectedRow.issues.map((issue, idx) => (
                        <li
                          key={idx}
                          className={cn(
                            "flex items-start gap-2 leading-snug",
                            issue.severity === "warning"
                              ? "text-[var(--status-warning)]"
                              : "text-[var(--status-danger)]"
                          )}
                        >
                          {issue.severity === "warning" ? (
                            <WarningIcon className="size-3.5 shrink-0 mt-0.5" aria-hidden="true" />
                          ) : (
                            <ErrorCircleIcon className="size-3.5 shrink-0 mt-0.5" aria-hidden="true" />
                          )}
                          <span>{issue.message_bn}</span>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <div className="rounded-md border border-[var(--status-success-border)] bg-[var(--status-success-bg)] px-3 py-2 text-xs text-[var(--status-success)] inline-flex items-center gap-1.5 w-full">
                      <CheckCircleIcon className="size-3.5 shrink-0" aria-hidden="true" />
                      {t.imports.validDataBadge}
                    </div>
                  )}
                </div>

                {/* Raw Source Columns */}
                {Object.keys(inspectedRow.rawPayload).length > 0 && (
                  <div>
                    <h3 className="text-xs font-semibold text-foreground mb-2">
                      {t.imports.rowDetailRawSection}
                    </h3>
                    <div className="rounded-md border border-border overflow-hidden">
                      <table className="w-full text-xs">
                        <tbody className="divide-y divide-border">
                          {Object.entries(inspectedRow.rawPayload).map(([k, v]) => (
                            <tr key={k} className="bg-card">
                              <td className="px-2.5 py-1.5 text-muted-foreground font-medium w-2/5 align-top break-words border-r border-border">
                                {k}
                              </td>
                              <td className="px-2.5 py-1.5 text-foreground font-mono break-words">
                                {v && String(v).trim() ? (
                                  String(v)
                                ) : (
                                  <span className="text-muted-foreground">—</span>
                                )}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}
              </div>

              <DialogFooter className="gap-2 sm:gap-2.5 pt-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setInspectedRow(null)}
                >
                  {t.common.close}
                </Button>
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
