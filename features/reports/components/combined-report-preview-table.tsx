"use client";

import { useMemo, useState } from "react";
import { Search, Layers, Users } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { EmptyState } from "@/components/ui/empty-state";
import { ExportReportDialog } from "./export-report-dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { formatBangladeshiPhone } from "@/domain/people/phone";
import type {
  BadgeTypeColor,
  CombinedReportRow,
  CombinedReportTier,
} from "@/domain/reports/types";

interface CombinedReportPreviewTableProps {
  rows: CombinedReportRow[];
  metadata?: {
    eventName: string;
    divisionName: string;
    locationName: string;
    reportDate: string;
  };
  hideExportDialog?: boolean;
}

function getBadgeColorClasses(color: BadgeTypeColor): string {
  switch (color) {
    case "সবুজ":
      return "bg-emerald-500/10 text-emerald-800 dark:text-emerald-300 border-emerald-500/20";
    case "হলুদ":
      return "bg-amber-500/10 text-amber-800 dark:text-amber-300 border-amber-500/20";
    case "কমলা":
      return "bg-orange-500/10 text-orange-800 dark:text-orange-300 border-orange-500/20";
    case "লাল":
    default:
      return "bg-rose-500/10 text-rose-800 dark:text-rose-300 border-rose-500/20";
  }
}

function getTierLabelBn(tier: CombinedReportTier): string {
  switch (tier) {
    case "deputy_head":
      return "উপ-প্রধান";
    case "assistant_deputy_head":
      return "সহকারী উপ-প্রধান";
    case "group_leader":
      return "গ্রুপ লিডার";
    case "group_member":
      return "গ্রুপ সদস্য";
  }
}

export function CombinedReportPreviewTable({
  rows,
  metadata,
  hideExportDialog,
}: CombinedReportPreviewTableProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedTier, setSelectedTier] = useState<string>("all");

  const filteredRows = useMemo(() => {
    return rows.filter((row) => {
      // Tier filter
      if (selectedTier !== "all" && row.tier !== selectedTier) {
        return false;
      }

      // Search query filter
      if (!searchQuery.trim()) {
        return true;
      }

      const q = searchQuery.toLowerCase().trim();
      const matchesName = row.name.toLowerCase().includes(q);
      const matchesBadge = row.badgeNoOriginal?.toLowerCase().includes(q);
      const matchesAnsarId = row.ansarId?.toLowerCase().includes(q);
      const matchesCode = row.codeNo?.toLowerCase().includes(q);
      const matchesPhone = row.phone?.toLowerCase().includes(q);

      return (
        matchesName ||
        matchesBadge ||
        matchesAnsarId ||
        matchesCode ||
        matchesPhone
      );
    });
  }, [rows, selectedTier, searchQuery]);

  return (
    <div className="space-y-4">
      {/* Table Controls: Search & Tier Tabs */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative w-full sm:w-80">
          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="নাম, ব্যাজ নং, আইডি বা মোবাইল খুঁজুন..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-8 text-base sm:text-sm"
          />
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 w-full sm:w-auto">
          <Tabs
            value={selectedTier}
            onValueChange={setSelectedTier}
            className="w-full sm:w-auto"
          >
            <TabsList className="grid grid-cols-5 w-full sm:w-auto">
              <TabsTrigger value="all" className="text-xs">
                সকল স্তর ({rows.length})
              </TabsTrigger>
              <TabsTrigger value="deputy_head" className="text-xs">
                উপ-প্রধান
              </TabsTrigger>
              <TabsTrigger value="assistant_deputy_head" className="text-xs">
                সহকারী উপ-প্রধান
              </TabsTrigger>
              <TabsTrigger value="group_leader" className="text-xs">
                গ্রুপ লিডার
              </TabsTrigger>
              <TabsTrigger value="group_member" className="text-xs">
                সদস্য
              </TabsTrigger>
            </TabsList>
          </Tabs>

          {!hideExportDialog && (
            <ExportReportDialog initialMetadata={metadata} />
          )}
        </div>
      </div>

      {/* Roster Data Table Container */}
      <div className="rounded-md border border-border bg-card overflow-hidden shadow-xs">
        <div className="overflow-x-auto">
          <Table>
            <TableHeader className="bg-muted/50">
              <TableRow>
                <TableHead className="w-16 text-center" scope="col">
                  ক্র. নং
                </TableHead>
                <TableHead className="w-24 text-center" scope="col">
                  ব্যাজ নং
                </TableHead>
                <TableHead className="w-24 text-center" scope="col">
                  ধরন
                </TableHead>
                <TableHead scope="col">নাম</TableHead>
                <TableHead scope="col">পদবি / সাংগঠনিক ভূমিকা</TableHead>
                <TableHead className="text-center" scope="col">
                  আইডি নং
                </TableHead>
                <TableHead className="text-center" scope="col">
                  কার্ড / কোড নং
                </TableHead>
                <TableHead className="text-center" scope="col">
                  মোবাইল নং
                </TableHead>
                <TableHead scope="col">পিতা</TableHead>
                <TableHead scope="col">মাতা</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredRows.length === 0 ? (
                <TableRow>
                  <TableCell
                    colSpan={10}
                    className="p-4 text-center"
                  >
                    <EmptyState
                      icon={searchQuery.trim() ? Search : Users}
                      title={
                        searchQuery.trim()
                          ? "কোনো সদস্য মেলেনি"
                          : "সম্মিলিত তালিকায় কোনো সদস্য অন্তর্ভুক্ত নেই"
                      }
                      description={
                        searchQuery.trim()
                          ? `"${searchQuery}" এর সাথে মিলে এমন কোনো কর্মী রেকর্ড পাওয়া যায়নি।`
                          : "গ্রুপ তৈরি করে সদস্য অন্তর্ভুক্ত করার পর এই তালিকায় সম্মিলিত রোস্টার দেখা যাবে।"
                      }
                      action={
                        searchQuery.trim()
                          ? {
                              label: "অনুসন্ধান রিসেট করুন",
                              onClick: () => setSearchQuery(""),
                            }
                          : undefined
                      }
                      className="border-0 shadow-none py-8"
                    />
                  </TableCell>
                </TableRow>
              ) : (
                filteredRows.map((row) => (
                  <TableRow
                    key={row.personId}
                    className="hover:bg-muted/30 transition-colors"
                  >
                    <TableCell className="text-center font-mono tabular-nums font-semibold">
                      {row.serialNoBn}
                    </TableCell>
                    <TableCell className="text-center font-mono tabular-nums font-semibold text-primary">
                      {row.badgeNoOriginal || "—"}
                    </TableCell>
                    <TableCell className="text-center">
                      <Badge
                        variant="outline"
                        className={`font-semibold text-xs ${getBadgeColorClasses(
                          row.badgeTypeLabel
                        )}`}
                      >
                        {row.badgeTypeLabel}
                      </Badge>
                    </TableCell>
                    <TableCell className="font-medium text-foreground">
                      {row.name}
                    </TableCell>
                    <TableCell>
                      <span className="text-xs text-muted-foreground">
                        {row.designationNameBn || getTierLabelBn(row.tier)}
                      </span>
                    </TableCell>
                    <TableCell className="text-center font-mono uppercase tabular-nums text-xs">
                      {row.ansarId || "—"}
                    </TableCell>
                    <TableCell className="text-center font-mono uppercase tabular-nums text-xs">
                      {row.codeNo || "—"}
                    </TableCell>
                    <TableCell className="text-center font-mono tabular-nums text-xs">
                      {row.phone ? formatBangladeshiPhone(row.phone) : "—"}
                    </TableCell>
                    <TableCell className="text-xs text-muted-foreground">
                      {row.fatherName || "—"}
                    </TableCell>
                    <TableCell className="text-xs text-muted-foreground">
                      {row.motherName || "—"}
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>

        {/* Footer Summary */}
        <div className="flex items-center justify-between border-t border-border px-4 py-3 bg-muted/20 text-xs text-muted-foreground">
          <div className="flex items-center gap-1.5">
            <Layers className="h-3.5 w-3.5 text-muted-foreground" />
            <span>
              প্রদর্শিত হচ্ছে:{" "}
              <strong className="text-foreground font-mono tabular-nums">
                {filteredRows.length}
              </strong>{" "}
              / {rows.length} জন
            </span>
          </div>
          <div>
            <span>ধারাবাহিক ক্রমিক নম্বর: ১ থেকে {rows.length} পর্যন্ত</span>
          </div>
        </div>
      </div>
    </div>
  );
}
