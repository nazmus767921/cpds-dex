"use client";

import { useState } from "react";
import {
  FileDown,
  FileSpreadsheet,
  Printer,
  ShieldAlert,
  ArrowRight,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { GroupReportPreviewTable } from "@/features/reports/components/group-report-preview-table";
import { defaultReportMetadata } from "@/features/reports/schemas/report-export-schema";
import { downloadReportFile } from "@/features/reports/lib/download-report";
import { enToBnDigits } from "@/domain/reports/badge-type-mapper";
import type { GroupReadinessIssue, GroupReportRow } from "@/domain/reports/types";
import type { GroupListItem } from "../services/group-service";

interface GroupReportViewProps {
  groupId: string;
  groupName: string;
  exportSlug: string;
  leader: {
    name: string;
    badgeNo: string | null;
  };
  assistantLeader: {
    name: string;
    badgeNo: string | null;
  } | null;
  readinessIssues: GroupReadinessIssue[];
  previewRows: GroupReportRow[];
  canEdit?: boolean;
  canManage?: boolean;
  allGroups?: GroupListItem[];
  onFixIssues?: () => void;
}

export function GroupReportView({
  groupId,
  exportSlug,
  leader,
  assistantLeader,
  readinessIssues,
  previewRows,
  canEdit = false,
  canManage = false,
  allGroups = [],
  onFixIssues,
}: GroupReportViewProps) {
  const [downloadingFormat, setDownloadingFormat] = useState<"pdf" | "xlsx" | null>(null);

  const isReady = readinessIssues.length === 0;

  const handleDownload = async (format: "pdf" | "xlsx") => {
    setDownloadingFormat(format);
    try {
      await downloadReportFile(
        `/api/reports/groups/${groupId}/${format}`,
        defaultReportMetadata,
        `${exportSlug}.${format}`,
        format === "pdf" ? "PDF" : "Excel"
      );
    } finally {
      setDownloadingFormat(null);
    }
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="space-y-5">
      {/* Top Document Action Bar */}
      <Card className="border bg-card/60 backdrop-blur-xs shadow-xs">
        <CardContent className="p-4 sm:p-5 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="text-base sm:text-lg font-bold text-foreground">
                গ্রুপ প্রতিবেদন প্রিভিউ
              </h2>
            </div>
            <div className="flex items-center gap-3 text-xs text-muted-foreground flex-wrap">
              <span>
                ফাইলের নাম:{" "}
                <code className="font-mono font-semibold text-foreground bg-muted px-1.5 py-0.5 rounded">
                  {exportSlug}
                </code>
              </span>
              <span>•</span>
              <span>
                মুদ্রিতব্য সদস্য:{" "}
                <strong className="font-mono text-foreground tabular-nums">
                  {enToBnDigits(previewRows.length)}
                </strong>{" "}
                জন
              </span>
            </div>
          </div>

          {/* Export Actions Toolbar */}
          <div className="flex items-center gap-2 flex-wrap shrink-0">
            <Button
              variant="default"
              size="sm"
              disabled={downloadingFormat !== null}
              onClick={() => handleDownload("pdf")}
              className="gap-2 font-semibold h-9 shadow-xs"
            >
              <FileDown className="size-4" />
              <span>
                {downloadingFormat === "pdf" ? "তৈরি হচ্ছে..." : "PDF ডাউনলোড"}
              </span>
            </Button>

            <Button
              variant="outline"
              size="sm"
              disabled={downloadingFormat !== null}
              onClick={() => handleDownload("xlsx")}
              className="gap-2 font-medium h-9 text-emerald-700 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-950/20"
            >
              <FileSpreadsheet className="size-4 text-emerald-600 dark:text-emerald-400" />
              <span>
                {downloadingFormat === "xlsx" ? "তৈরি হচ্ছে..." : "Excel ডাউনলোড"}
              </span>
            </Button>

            <Button
              variant="outline"
              size="sm"
              onClick={handlePrint}
              className="gap-2 font-medium h-9"
            >
              <Printer className="size-4 text-muted-foreground" />
              <span>প্রিন্ট</span>
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Readiness Warning Notice (if any) */}
      {!isReady && (
        <Alert className="border-amber-500/40 bg-amber-500/10 text-amber-950 dark:text-amber-200">
          <ShieldAlert className="size-4 text-amber-600 dark:text-amber-400" />
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 w-full">
            <div>
              <AlertTitle className="text-sm font-semibold">
                প্রতিবেদন চূড়ান্ত করার আগে নিচের বিষয়গুলো লক্ষ্য করুন:
              </AlertTitle>
              <AlertDescription className="text-xs mt-1 space-y-1">
                <ul className="list-disc list-inside space-y-0.5">
                  {readinessIssues.map((issue, idx) => (
                    <li key={idx}>
                      {issue.code === "GROUP_MISSING_ASSISTANT_LEADER"
                        ? "সহকারী গ্রুপ লিডার নির্ধারিত নেই (তালিকার প্রথম সারি ফাঁকা থাকবে)।"
                        : issue.code === "GROUP_NO_MEMBERS"
                        ? "গ্রুপে কোনো সদস্য নেই — রোস্টার ফাঁকা থাকবে।"
                        : issue.messageBn}
                    </li>
                  ))}
                </ul>
              </AlertDescription>
            </div>
            {onFixIssues && (
              <Button
                variant="outline"
                size="sm"
                onClick={onFixIssues}
                className="gap-1.5 text-xs font-semibold shrink-0 bg-background/80 hover:bg-background border-amber-500/30 text-amber-900 dark:text-amber-200"
              >
                <span>সদস্য ব্যবস্থাপনায় গিয়ে ঠিক করুন</span>
                <ArrowRight className="size-3.5" />
              </Button>
            )}
          </div>
        </Alert>
      )}



      {/* Main Full-Width Roster Table */}
      <div className="space-y-2">
        <GroupReportPreviewTable
          groupId={groupId}
          rows={previewRows}
          canEdit={canEdit}
          canManage={canManage}
          allGroups={allGroups}
        />
      </div>
    </div>
  );
}
