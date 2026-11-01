"use client";

import Link from "next/link";
import {
  FileText,
  FileSpreadsheet,
  Archive,
  ArrowLeft,
  Calendar,
  MapPin,
  Clock,
  User,
  ShieldCheck,
  Tag,
} from "lucide-react";
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
} from "@/components/ui/card";
import {
  Table,
  TableHeader,
  TableBody,
  TableHead,
  TableRow,
  TableCell,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { formatBangladeshiPhone } from "@/domain/people/phone";
import { buttonVariants } from "@/components/ui/button";
import type { ReportRunDetail } from "../services/snapshot-service";
import type {
  CombinedReportPayload,
  GroupReportPayload,
  AllGroupsReportPayload,
} from "@/domain/reports/types";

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

const BADGE_COLOR_STYLES: Record<string, string> = {
  সবুজ: "bg-emerald-500/15 text-emerald-700 border-emerald-500/30",
  হলুদ: "bg-amber-500/15 text-amber-700 border-amber-500/30",
  কমলা: "bg-orange-500/15 text-orange-700 border-orange-500/30",
  লাল: "bg-rose-500/15 text-rose-700 border-rose-500/30",
};

export function SnapshotDetailView({
  detail,
  canExport,
}: SnapshotDetailViewProps) {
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
          <ArrowLeft className="size-3.5" />
          <span>প্রতিবেদন ইতিহাসে ফিরুন</span>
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
                    ? "সম্মিলিত প্রতিবেদন"
                    : detail.reportType === "group_single"
                    ? "একক গ্রুপ প্রতিবেদন"
                    : "সকল গ্রুপ প্রতিবেদন"}
                </Badge>
                {detail.notes && (
                  <Badge variant="secondary" className="text-xs font-normal">
                    <Tag className="size-3 mr-1" />
                    {detail.notes}
                  </Badge>
                )}
              </div>
              <CardDescription className="text-xs sm:text-sm mt-1 flex items-center gap-4 flex-wrap">
                <span className="inline-flex items-center gap-1 text-muted-foreground">
                  <MapPin className="size-3.5" />
                  {detail.divisionName} • {detail.locationName}
                </span>
                <span className="inline-flex items-center gap-1 text-muted-foreground">
                  <Calendar className="size-3.5" />
                  {detail.reportDate}
                </span>
                <span className="inline-flex items-center gap-1 text-muted-foreground">
                  <Clock className="size-3.5" />
                  {new Date(detail.createdAt).toLocaleString("bn-BD")}
                </span>
                <span className="inline-flex items-center gap-1 text-muted-foreground">
                  <User className="size-3.5" />
                  {detail.creatorName ?? detail.creatorEmail}
                </span>
              </CardDescription>
            </div>

            {/* Action buttons */}
            {canExport && (
              <div className="flex items-center gap-2 self-stretch sm:self-auto flex-wrap">
                <a
                  href={`/api/reports/history/${detail.id}/download?format=pdf`}
                  download
                  className={buttonVariants({ variant: "outline", size: "sm", className: "h-8 text-xs gap-1.5 flex-1 sm:flex-none" })}
                >
                  <FileText className="size-3.5 text-rose-600" />
                  <span>PDF ডাউনলোড</span>
                </a>
                <a
                  href={`/api/reports/history/${detail.id}/download?format=xlsx`}
                  download
                  className={buttonVariants({ variant: "outline", size: "sm", className: "h-8 text-xs gap-1.5 flex-1 sm:flex-none" })}
                >
                  <FileSpreadsheet className="size-3.5 text-emerald-600" />
                  <span>Excel ডাউনলোড</span>
                </a>
                {detail.reportType === "group_all" && (
                  <a
                    href={`/api/reports/history/${detail.id}/download?format=zip`}
                    download
                    className={buttonVariants({ variant: "outline", size: "sm", className: "h-8 text-xs gap-1.5 flex-1 sm:flex-none" })}
                  >
                    <Archive className="size-3.5 text-purple-600" />
                    <span>ZIP ডাউনলোড</span>
                  </a>
                )}
              </div>
            )}
          </div>
        </CardHeader>

        <CardContent className="p-0">
          <div className="px-5 py-2.5 bg-muted/30 border-b border-border flex items-center justify-between text-xs text-muted-foreground">
            <span className="flex items-center gap-1.5">
              <ShieldCheck className="size-4 text-emerald-600 shrink-0" />
              <span>
                অপরিবর্তনীয় স্ন্যাপশট রেকর্ড (মোট {rows.length} জন অন্তর্ভুক্ত)
              </span>
            </span>
            <span className="font-mono text-[11px]">
              আইডি: {detail.snapshot.id}
            </span>
          </div>

          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow className="bg-muted/40 text-xs">
                  <TableHead className="px-4 py-2.5 text-center font-medium text-muted-foreground w-14">
                    ক্র. নং
                  </TableHead>
                  <TableHead className="px-4 py-2.5 font-medium text-muted-foreground">
                    ব্যাজ নং
                  </TableHead>
                  <TableHead className="px-4 py-2.5 font-medium text-muted-foreground">
                    ধরন (রং)
                  </TableHead>
                  <TableHead className="px-4 py-2.5 font-medium text-muted-foreground">
                    নাম ও পরিচয়
                  </TableHead>
                  <TableHead className="px-4 py-2.5 font-medium text-muted-foreground">
                    আইডি ও কার্ড
                  </TableHead>
                  <TableHead className="px-4 py-2.5 font-medium text-muted-foreground">
                    মোবাইল নং
                  </TableHead>
                  <TableHead className="px-4 py-2.5 font-medium text-muted-foreground">
                    পিতা ও মাতা
                  </TableHead>
                  <TableHead className="px-4 py-2.5 font-medium text-muted-foreground">
                    পদবি / ভূমিকা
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
                    const badgeClass =
                      row.badgeTypeLabel ? BADGE_COLOR_STYLES[row.badgeTypeLabel] || "" : "";
                    return (
                      <TableRow key={row.personId || idx} className="text-xs hover:bg-muted/20">
                        <TableCell className="px-4 py-2 text-center font-mono tabular-nums text-muted-foreground">
                          {row.serialNoBn || row.serialNo || idx + 1}
                        </TableCell>
                        <TableCell className="px-4 py-2 font-mono font-semibold text-foreground">
                          {row.badgeNoOriginal || row.badgeNo || "-"}
                        </TableCell>
                        <TableCell className="px-4 py-2">
                          <Badge
                            variant="outline"
                            className={`text-[11px] font-medium ${badgeClass}`}
                          >
                            {row.badgeTypeLabel || "-"}
                          </Badge>
                        </TableCell>
                        <TableCell className="px-4 py-2 font-medium text-foreground">
                          {row.name || "-"}
                          {row.groupLabel && (
                            <span className="block text-[10px] text-muted-foreground font-mono">
                              {row.groupLabel}
                            </span>
                          )}
                        </TableCell>
                        <TableCell className="px-4 py-2 font-mono text-[11px] text-muted-foreground uppercase">
                          <div>আইডি: {row.ansarId || "-"}</div>
                          <div>কার্ড: {row.codeNo || "-"}</div>
                        </TableCell>
                        <TableCell className="px-4 py-2 font-mono text-[11px] text-muted-foreground">
                          {row.phone ? formatBangladeshiPhone(row.phone) : "-"}
                        </TableCell>
                        <TableCell className="px-4 py-2 text-muted-foreground text-[11px]">
                          <div>পিতা: {row.fatherName || "-"}</div>
                          <div>মাতা: {row.motherName || "-"}</div>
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
