"use client";

import { useRef, useState } from "react";
import { useVirtualizer } from "@tanstack/react-virtual";
import { toast } from "sonner";
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  AlertTriangle,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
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
import type { BatchValidationSummary, ImportRowState, RowIssue } from "@/domain/imports/row-validator";
import { commitBatchAction, cancelBatchAction } from "../actions/import-actions";
import { useI18n } from "@/lib/i18n";
import { enToBnDigits } from "@/domain/reports/badge-type-mapper";

export interface PreviewRowData {
  id: string;
  rowNumber: number;
  mappedPayload: {
    name?: string;
    ansar_id?: string;
    code_no?: string;
    phone?: string;
    badge_no_original?: string;
    father_name?: string;
    mother_name?: string;
    designation_title?: string;
  };
  validationState: ImportRowState;
  issues: RowIssue[];
}

export interface ImportPreviewStepProps {
  batchId: string;
  summary: BatchValidationSummary;
  rows?: PreviewRowData[];
  onCommitted: (count: number) => void;
  onBack: () => void;
  onCancelled: () => void;
}

export function ImportPreviewStep({
  batchId,
  summary,
  rows = [],
  onCommitted,
  onBack,
  onCancelled,
}: ImportPreviewStepProps) {
  const { t } = useI18n();
  const [filter, setFilter] = useState<"all" | "valid" | "issues">("all");
  const [isCommitting, setIsCommitting] = useState(false);
  const [isCancelling, setIsCancelling] = useState(false);
  const [cancelDialogOpen, setCancelDialogOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Virtualization ref
  const parentRef = useRef<HTMLDivElement>(null);

  // Filtered rows
  const filteredRows = rows.filter((r) => {
    if (filter === "valid") {
      return r.validationState === "valid" || r.validationState === "warning";
    }
    if (filter === "issues") {
      return r.validationState === "invalid" || r.validationState === "duplicate";
    }
    return true;
  });

  // Calculate eligible count directly from validated rows prop (valid + warning)
  const eligibleToCommitCount = rows.filter(
    (r) => r.validationState === "valid" || r.validationState === "warning"
  ).length;

  // TanStack Virtualizer
  const rowVirtualizer = useVirtualizer({
    count: filteredRows.length,
    getScrollElement: () => parentRef.current,
    estimateSize: () => 52,
    overscan: 10,
  });

  const virtualRows = rowVirtualizer.getVirtualItems();
  const totalSize = rowVirtualizer.getTotalSize();
  const paddingTop = virtualRows.length > 0 ? virtualRows[0]?.start ?? 0 : 0;
  const paddingBottom =
    virtualRows.length > 0
      ? totalSize - (virtualRows[virtualRows.length - 1]?.end ?? 0)
      : 0;

  const handleCommit = async () => {
    setIsCommitting(true);
    setError(null);
    try {
      const res = await commitBatchAction(batchId);
      if (res.success && res.committedRows !== undefined) {
        onCommitted(res.committedRows);
      } else {
        setError(res.error || "ইম্পোর্ট সম্পন্ন করতে ব্যর্থ হয়েছে");
      }
    } catch (err: unknown) {
      if (err instanceof Error) {
        setError(err.message);
      } else {
        setError("অপ্রত্যাশিত ত্রুটি ঘটেছে");
      }
    } finally {
      setIsCommitting(false);
    }
  };

  const handleCancelConfirm = async () => {
    setIsCancelling(true);
    const res = await cancelBatchAction(batchId);
    setIsCancelling(false);
    if (res.success) {
      setCancelDialogOpen(false);
      onCancelled();
    } else {
      toast.error(res.error || t.imports.batchCancelError);
      setCancelDialogOpen(false);
    }
  };

  const getStatusBadge = (state: string) => {
    switch (state) {
      case "valid":
        return <Badge className="bg-emerald-600 hover:bg-emerald-700">{t.imports.filterValid}</Badge>;
      case "warning":
        return <Badge className="bg-amber-500 hover:bg-amber-600">{t.imports.warningRowsMetric}</Badge>;
      case "duplicate":
        return <Badge variant="destructive">{t.imports.duplicateRowsMetric}</Badge>;
      case "invalid":
        return <Badge variant="destructive">{t.imports.invalidRowsMetric}</Badge>;
      default:
        return <Badge variant="outline">{state}</Badge>;
    }
  };

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      {/* Metric Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
        <Card className="p-4 flex flex-col justify-between shadow-none border border-border">
          <span className="text-xs text-muted-foreground font-medium">{t.imports.totalRowsMetric}</span>
          <span className="text-2xl font-bold tabular-nums">{enToBnDigits(summary.totalRows)}</span>
        </Card>
        <Card className="p-4 flex flex-col justify-between shadow-none border border-emerald-500/25 bg-emerald-500/5">
          <span className="text-xs text-emerald-800 dark:text-emerald-400 font-medium">{t.imports.validRowsMetric}</span>
          <span className="text-2xl font-bold text-emerald-700 dark:text-emerald-400 tabular-nums">
            {enToBnDigits(summary.validRows)}
          </span>
        </Card>
        <Card className="p-4 flex flex-col justify-between shadow-none border border-amber-500/25 bg-amber-500/5">
          <span className="text-xs text-amber-800 dark:text-amber-400 font-medium">{t.imports.warningRowsMetric}</span>
          <span className="text-2xl font-bold text-amber-700 dark:text-amber-400 tabular-nums">
            {enToBnDigits(summary.warningRows)}
          </span>
        </Card>
        <Card className="p-4 flex flex-col justify-between shadow-none border border-red-500/25 bg-red-500/5">
          <span className="text-xs text-red-800 dark:text-red-400 font-medium">{t.imports.invalidRowsMetric}</span>
          <span className="text-2xl font-bold text-red-700 dark:text-red-400 tabular-nums">
            {enToBnDigits(summary.invalidRows)}
          </span>
        </Card>
        <Card className="p-4 flex flex-col justify-between shadow-none border border-orange-500/25 bg-orange-500/5">
          <span className="text-xs text-orange-800 dark:text-orange-400 font-medium">{t.imports.duplicateRowsMetric}</span>
          <span className="text-2xl font-bold text-orange-700 dark:text-orange-400 tabular-nums">
            {enToBnDigits(summary.duplicateRows)}
          </span>
        </Card>
      </div>

      {error && (
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertTitle>{t.imports.errorAlertTitle}</AlertTitle>
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      {/* Partial import explanation banner */}
      <Alert className="bg-muted/50 border-border">
        <AlertTriangle className="h-4 w-4 text-amber-600" />
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between w-full gap-2">
          <div>
            <AlertTitle className="text-sm font-semibold">{t.imports.partialPolicyTitle}</AlertTitle>
            <AlertDescription className="text-xs text-muted-foreground mt-1">
              {t.imports.partialPolicyDesc.replace("{count}", enToBnDigits(eligibleToCommitCount))}
            </AlertDescription>
          </div>
          <Button
            type="button"
            variant="outline"
            size="xs"
            onClick={onBack}
            className="text-xs shrink-0 self-start sm:self-center active:scale-[0.96] transition-transform"
          >
            {t.imports.reviewColumnsBtn}
          </Button>
        </div>
      </Alert>

      {/* Table & Filtering */}
      <Card className="shadow-none border border-border">
        <CardHeader className="flex flex-row items-center justify-between pb-3">
          <div>
            <CardTitle className="text-base">{t.imports.rowPreviewTitle}</CardTitle>
            <CardDescription className="text-xs">
              {t.imports.rowPreviewDesc}
            </CardDescription>
          </div>
          <div className="flex items-center gap-1 bg-muted p-1 rounded-md text-xs">
            <button
              type="button"
              onClick={() => setFilter("all")}
              className={`px-3 py-1 rounded-sm font-medium transition-colors ${
                filter === "all" ? "bg-background shadow-xs text-foreground" : "text-muted-foreground"
              }`}
            >
              {t.imports.filterAll} ({enToBnDigits(summary.totalRows)})
            </button>
            <button
              type="button"
              onClick={() => setFilter("valid")}
              className={`px-3 py-1 rounded-sm font-medium transition-colors ${
                filter === "valid" ? "bg-background shadow-xs text-emerald-600" : "text-muted-foreground"
              }`}
            >
              {t.imports.filterValid} ({enToBnDigits(eligibleToCommitCount)})
            </button>
            <button
              type="button"
              onClick={() => setFilter("issues")}
              className={`px-3 py-1 rounded-sm font-medium transition-colors ${
                filter === "issues" ? "bg-background shadow-xs text-red-600" : "text-muted-foreground"
              }`}
            >
              {t.imports.filterIssues} ({enToBnDigits(summary.invalidRows + summary.duplicateRows)})
            </button>
          </div>
        </CardHeader>
        <CardContent>
          <div ref={parentRef} className="border rounded-md overflow-x-auto max-h-[450px]">
            <Table>
              <TableHeader className="sticky top-0 bg-background z-10 shadow-xs">
                <TableRow>
                  <TableHead className="w-12 text-center">#</TableHead>
                  <TableHead className="w-24">{t.imports.previewColStatus}</TableHead>
                  <TableHead>{t.imports.previewColName}</TableHead>
                  <TableHead>{t.imports.previewColAnsarId}</TableHead>
                  <TableHead>{t.imports.previewColMobile}</TableHead>
                  <TableHead>{t.imports.previewColBadgeNo}</TableHead>
                  <TableHead>{t.imports.previewColIssues}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredRows.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={7} className="h-24 text-center text-muted-foreground text-sm">
                      {t.imports.noRowsInFilter}
                    </TableCell>
                  </TableRow>
                ) : (
                  <>
                    {paddingTop > 0 && (
                      <tr>
                        <td colSpan={7} style={{ height: `${paddingTop}px` }} />
                      </tr>
                    )}
                    {virtualRows.map((virtualRow) => {
                      const r = filteredRows[virtualRow.index];
                      if (!r) return null;
                      const issuesList = Array.isArray(r.issues) ? (r.issues as RowIssue[]) : [];
                      return (
                        <TableRow key={virtualRow.key} data-index={virtualRow.index}>
                          <TableCell className="text-center font-mono text-xs tabular-nums text-muted-foreground">
                            {enToBnDigits(r.rowNumber)}
                          </TableCell>
                          <TableCell>{getStatusBadge(r.validationState)}</TableCell>
                          <TableCell className="font-medium text-sm">
                            {r.mappedPayload?.name || <span className="text-red-500 italic">{t.imports.missingBadgePlaceholder}</span>}
                          </TableCell>
                          <TableCell className="font-mono text-xs">
                            {r.mappedPayload?.ansar_id || (
                              <span className="text-red-500 italic">{t.imports.missingBadgePlaceholder}</span>
                            )}
                          </TableCell>
                          <TableCell className="font-mono text-xs">
                            {r.mappedPayload?.phone || "-"}
                          </TableCell>
                          <TableCell className="font-mono text-xs">
                            {r.mappedPayload?.badge_no_original || "-"}
                          </TableCell>
                          <TableCell className="text-xs">
                            {issuesList.length > 0 ? (
                              <ul className="list-disc list-inside text-red-600 dark:text-red-400 space-y-0.5">
                                {issuesList.map((issue, idx) => (
                                  <li key={idx}>{issue.message_bn}</li>
                                ))}
                              </ul>
                            ) : (
                              <span className="text-emerald-600 flex items-center gap-1">
                                <CheckCircle2 className="h-3.5 w-3.5 inline" /> {t.imports.validDataBadge}
                              </span>
                            )}
                          </TableCell>
                        </TableRow>
                      );
                    })}
                    {paddingBottom > 0 && (
                      <tr>
                        <td colSpan={7} style={{ height: `${paddingBottom}px` }} />
                      </tr>
                    )}
                  </>
                )}
              </TableBody>
            </Table>
          </div>

          <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pt-6">
            <div className="flex items-center gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={onBack}
                disabled={isCommitting || isCancelling}
                className="active:scale-[0.96] transition-transform"
              >
                <ArrowLeft className="h-4 w-4 mr-2" />
                {t.imports.changeMappingBtn}
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => setCancelDialogOpen(true)}
                disabled={isCommitting || isCancelling}
                className="text-muted-foreground hover:text-destructive active:scale-[0.96] transition-transform"
              >
                {t.imports.cancelImportBtn}
              </Button>
            </div>

            <Button
              type="button"
              disabled={isCommitting || isCancelling || eligibleToCommitCount === 0}
              onClick={handleCommit}
              className="bg-emerald-600 hover:bg-emerald-700 text-white w-full sm:w-auto active:scale-[0.96] transition-transform"
            >
              {isCommitting
                ? t.imports.savingCommit
                : t.imports.commitActionBtn.replace("{count}", enToBnDigits(eligibleToCommitCount))}
            </Button>
          </div>
        </CardContent>
      </Card>
      {/* Cancel Import Confirmation Dialog */}
      <AlertDialog open={cancelDialogOpen} onOpenChange={setCancelDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t.imports.cancelModalTitle}</AlertDialogTitle>
            <AlertDialogDescription>
              {t.imports.cancelModalDesc}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isCancelling}>{t.imports.cancelModalBack}</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              onClick={handleCancelConfirm}
              disabled={isCancelling}
              className="active:scale-[0.96] transition-transform"
            >
              {isCancelling ? t.imports.cancellingState : t.imports.cancelModalConfirm}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
