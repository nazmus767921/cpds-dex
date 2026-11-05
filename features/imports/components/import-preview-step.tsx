"use client";

import { useState } from "react";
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

export interface PreviewRowData {
  id: string;
  rowNumber: number;
  mappedPayload: {
    name?: string;
    ansar_id?: string;
    phone?: string;
    badge_no_original?: string;
    code_no?: string;
    father_name?: string;
    mother_name?: string;
    designation_name?: string;
  } | null;
  validationState: ImportRowState | string;
  issues: RowIssue[] | unknown;
  resolutionAction: string;
}

interface ImportPreviewStepProps {
  batchId: string;
  summary: BatchValidationSummary;
  rows?: PreviewRowData[];
  onCommitted: (committedRows: number) => void;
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
  const [filter, setFilter] = useState<"all" | "valid" | "issues">("all");
  const [isCommitting, setIsCommitting] = useState(false);
  const [isCancelling, setIsCancelling] = useState(false);
  const [cancelDialogOpen, setCancelDialogOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const filteredRows = rows.filter((r) => {
    if (filter === "valid") return r.validationState === "valid" || r.validationState === "warning";
    if (filter === "issues") return r.validationState === "invalid" || r.validationState === "duplicate";
    return true;
  });

  const eligibleToCommitCount = summary.validRows + summary.warningRows;

  const handleCommit = async () => {
    if (eligibleToCommitCount === 0) {
      setError("কমিট করার মতো কোনো বৈধ তথ্য নেই");
      return;
    }

    setIsCommitting(true);
    setError(null);

    const res = await commitBatchAction(batchId);
    setIsCommitting(false);

    if (!res.success || res.committedRows === undefined) {
      setError(res.error || "কমিট করতে ব্যর্থ হয়েছে");
      return;
    }

    toast.success(`${res.committedRows} জন আনসার সফলভাবে ডাটাবেজে অন্তর্ভুক্ত হয়েছে`);
    onCommitted(res.committedRows);
  };

  const handleCancelConfirm = async () => {
    setIsCancelling(true);
    const res = await cancelBatchAction(batchId);
    setIsCancelling(false);
    if (res.success) {
      toast.success("ইম্পোর্ট ব্যাচটি সফলভাবে বাতিল করা হয়েছে");
      setCancelDialogOpen(false);
      onCancelled();
    } else {
      toast.error(res.error || "ব্যাচ বাতিল করতে ব্যর্থ হয়েছে");
      setCancelDialogOpen(false);
    }
  };

  const getStatusBadge = (state: string) => {
    switch (state) {
      case "valid":
        return <Badge className="bg-emerald-600 hover:bg-emerald-700">বৈধ</Badge>;
      case "warning":
        return <Badge className="bg-amber-500 hover:bg-amber-600">সতর্কতা</Badge>;
      case "duplicate":
        return <Badge variant="destructive">ডুপ্লিকেট</Badge>;
      case "invalid":
        return <Badge variant="destructive">ত্রুটিপূর্ণ</Badge>;
      default:
        return <Badge variant="outline">{state}</Badge>;
    }
  };

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      {/* Metric Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
        <Card className="p-4 flex flex-col justify-between">
          <span className="text-xs text-muted-foreground font-medium">মোট সারি</span>
          <span className="text-2xl font-bold tabular-nums">{summary.totalRows}</span>
        </Card>
        <Card className="p-4 flex flex-col justify-between border-emerald-200 dark:border-emerald-900 bg-emerald-50/30 dark:bg-emerald-950/20">
          <span className="text-xs text-emerald-800 dark:text-emerald-400 font-medium">বৈধ সারি</span>
          <span className="text-2xl font-bold text-emerald-700 dark:text-emerald-400 tabular-nums">
            {summary.validRows}
          </span>
        </Card>
        <Card className="p-4 flex flex-col justify-between border-amber-200 dark:border-amber-900 bg-amber-50/30 dark:bg-amber-950/20">
          <span className="text-xs text-amber-800 dark:text-amber-400 font-medium">সতর্কতা</span>
          <span className="text-2xl font-bold text-amber-700 dark:text-amber-400 tabular-nums">
            {summary.warningRows}
          </span>
        </Card>
        <Card className="p-4 flex flex-col justify-between border-red-200 dark:border-red-900 bg-red-50/30 dark:bg-red-950/20">
          <span className="text-xs text-red-800 dark:text-red-400 font-medium">ত্রুটিপূর্ণ সারি</span>
          <span className="text-2xl font-bold text-red-700 dark:text-red-400 tabular-nums">
            {summary.invalidRows}
          </span>
        </Card>
        <Card className="p-4 flex flex-col justify-between border-orange-200 dark:border-orange-900 bg-orange-50/30 dark:bg-orange-950/20">
          <span className="text-xs text-orange-800 dark:text-orange-400 font-medium">ডুপ্লিকেট</span>
          <span className="text-2xl font-bold text-orange-700 dark:text-orange-400 tabular-nums">
            {summary.duplicateRows}
          </span>
        </Card>
      </div>

      {error && (
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertTitle>ত্রুটি</AlertTitle>
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      {/* Partial import explanation banner */}
      <Alert className="bg-muted/50 border-border">
        <AlertTriangle className="h-4 w-4 text-amber-600" />
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between w-full gap-2">
          <div>
            <AlertTitle className="text-sm font-semibold">আংশিক ইম্পোর্ট নীতি</AlertTitle>
            <AlertDescription className="text-xs text-muted-foreground mt-1">
              কমিট বাটনে চাপলে শুধুমাত্র <strong>{eligibleToCommitCount}</strong> টি বৈধ সারি
              ডাটাবেজে যুক্ত হবে। ডুপ্লিকেট বা ত্রুটিপূর্ণ সারিগুলো স্বয়ংক্রিয়ভাবে বাদ দেওয়া হবে।
            </AlertDescription>
          </div>
          <Button
            type="button"
            variant="outline"
            size="xs"
            onClick={onBack}
            className="text-xs shrink-0 self-start sm:self-center"
          >
            কলাম মিলিয়ে দেখুন
          </Button>
        </div>
      </Alert>

      {/* Table & Filtering */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between pb-3">
          <div>
            <CardTitle className="text-base">সারিভিত্তিক প্রিভিউ</CardTitle>
            <CardDescription className="text-xs">
              যাচাইকৃত তথ্যের বিস্তারিত তালিকা ও সম্ভাব্য অসঙ্গতিসমূহ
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
              সব ({summary.totalRows})
            </button>
            <button
              type="button"
              onClick={() => setFilter("valid")}
              className={`px-3 py-1 rounded-sm font-medium transition-colors ${
                filter === "valid" ? "bg-background shadow-xs text-emerald-600" : "text-muted-foreground"
              }`}
            >
              বৈধ ({eligibleToCommitCount})
            </button>
            <button
              type="button"
              onClick={() => setFilter("issues")}
              className={`px-3 py-1 rounded-sm font-medium transition-colors ${
                filter === "issues" ? "bg-background shadow-xs text-red-600" : "text-muted-foreground"
              }`}
            >
              সমস্যাযুক্ত ({summary.invalidRows + summary.duplicateRows})
            </button>
          </div>
        </CardHeader>
        <CardContent>
          <div className="border rounded-md overflow-x-auto max-h-[450px]">
            <Table>
              <TableHeader className="sticky top-0 bg-background z-10 shadow-xs">
                <TableRow>
                  <TableHead className="w-12 text-center">#</TableHead>
                  <TableHead className="w-24">অবস্থা</TableHead>
                  <TableHead>নাম</TableHead>
                  <TableHead>আনসার আইডি</TableHead>
                  <TableHead>মোবাইল</TableHead>
                  <TableHead>ব্যাজ নং</TableHead>
                  <TableHead>মন্তব্য / সমস্যা</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredRows.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={7} className="h-24 text-center text-muted-foreground text-sm">
                      নির্বাচিত ফিল্টারে কোনো তথ্য পাওয়া যায়নি
                    </TableCell>
                  </TableRow>
                ) : (
                  filteredRows.map((r) => {
                    const issuesList = Array.isArray(r.issues) ? (r.issues as RowIssue[]) : [];
                    return (
                      <TableRow key={r.id || r.rowNumber}>
                        <TableCell className="text-center font-mono text-xs tabular-nums text-muted-foreground">
                          {r.rowNumber}
                        </TableCell>
                        <TableCell>{getStatusBadge(r.validationState)}</TableCell>
                        <TableCell className="font-medium text-sm">
                          {r.mappedPayload?.name || <span className="text-red-500 italic">অনুপস্থিত</span>}
                        </TableCell>
                        <TableCell className="font-mono text-xs">
                          {r.mappedPayload?.ansar_id || (
                            <span className="text-red-500 italic">অনুপস্থিত</span>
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
                              <CheckCircle2 className="h-3.5 w-3.5 inline" /> সঠিক তথ্য
                            </span>
                          )}
                        </TableCell>
                      </TableRow>
                    );
                  })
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
              >
                <ArrowLeft className="h-4 w-4 mr-2" />
                ম্যাপিং পরিবর্তন
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => setCancelDialogOpen(true)}
                disabled={isCommitting || isCancelling}
                className="text-muted-foreground hover:text-destructive"
              >
                ইম্পোর্ট বাতিল
              </Button>
            </div>

            <Button
              type="button"
              disabled={isCommitting || isCancelling || eligibleToCommitCount === 0}
              onClick={handleCommit}
              className="bg-emerald-600 hover:bg-emerald-700 text-white w-full sm:w-auto"
            >
              {isCommitting ? "সংরক্ষণ করা হচ্ছে..." : `কমিট করুন (${eligibleToCommitCount} জন যুক্ত করুন)`}
            </Button>
          </div>
        </CardContent>
      </Card>
      {/* Cancel Import Confirmation Dialog */}
      <AlertDialog open={cancelDialogOpen} onOpenChange={setCancelDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>ইম্পোর্ট বাতিল নিশ্চিতকরণ</AlertDialogTitle>
            <AlertDialogDescription>
              আপনি কি নিশ্চিতভাবে এই ইম্পোর্ট ব্যাচটি বাতিল করতে চান? এতে প্রক্রিয়াকৃত ডেটা সংরক্ষিত হবে না।
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isCancelling}>না, ফিরে যান</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              onClick={handleCancelConfirm}
              disabled={isCancelling}
            >
              {isCancelling ? "বাতিল হচ্ছে..." : "হ্যাঁ, বাতিল করুন"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}