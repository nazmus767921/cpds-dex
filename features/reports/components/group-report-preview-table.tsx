"use client";

import { useState } from "react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Search } from "lucide-react";
import { formatBangladeshiPhone } from "@/domain/people/phone";
import type { GroupReportRow } from "@/domain/reports/types";

interface GroupReportPreviewTableProps {
  rows: GroupReportRow[];
}

export function GroupReportPreviewTable({ rows }: GroupReportPreviewTableProps) {
  const [searchQuery, setSearchQuery] = useState("");

  const filteredRows = rows.filter((row) => {
    if (!searchQuery.trim()) return true;
    const query = searchQuery.toLowerCase().trim();
    return (
      row.name.toLowerCase().includes(query) ||
      (row.badgeNo && row.badgeNo.toLowerCase().includes(query)) ||
      (row.ansarId && row.ansarId.toLowerCase().includes(query)) ||
      (row.phone && row.phone.includes(query))
    );
  });

  return (
    <div className="space-y-4">
      {/* Search Bar */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="relative w-full sm:w-80">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="নাম, ব্যাজ বা আইডি দিয়ে খুঁজুন..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-9 text-base sm:text-sm"
          />
        </div>
        <div className="text-sm text-muted-foreground font-medium">
          মোট সদস্যঃ <span className="font-mono font-bold text-foreground">{rows.length}</span> জন
        </div>
      </div>

      {/* Table */}
      <div className="rounded-md border bg-card overflow-x-auto">
        <Table>
          <TableHeader className="bg-muted/50">
            <TableRow>
              <TableHead className="w-16 text-center">ক্র. নং</TableHead>
              <TableHead className="w-24 text-center">ব্যাজ নং</TableHead>
              <TableHead className="w-24 text-center">ধরন</TableHead>
              <TableHead className="w-32 text-center">আইডি নং</TableHead>
              <TableHead className="w-28 text-center">কোড নং</TableHead>
              <TableHead className="min-w-[160px]">নাম ও ভূমিকা</TableHead>
              <TableHead className="w-32 text-center">মোবাইল নং</TableHead>
              <TableHead className="min-w-[140px]">পিতা</TableHead>
              <TableHead className="min-w-[140px]">মাতা</TableHead>
              <TableHead className="w-28 text-center">স্বাক্ষর</TableHead>
              <TableHead className="w-24 text-center">মন্তব্য</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filteredRows.length === 0 ? (
              <TableRow>
                <TableCell colSpan={11} className="h-24 text-center text-muted-foreground">
                  কোনো রেকর্ড পাওয়া যায়নি।
                </TableCell>
              </TableRow>
            ) : (
              filteredRows.map((row) => {
                const isAssistant = row.membershipRole === "assistant_group_leader";
                return (
                  <TableRow
                    key={row.personId}
                    className={isAssistant ? "bg-amber-500/5 hover:bg-amber-500/10 font-medium" : undefined}
                  >
                    <TableCell className="text-center font-mono font-bold">
                      {row.serialNoBn}
                    </TableCell>
                    <TableCell className="text-center font-mono font-semibold">
                      {row.badgeNo || <span className="text-muted-foreground italic">নেই</span>}
                    </TableCell>
                    <TableCell className="text-center">
                      <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-semibold text-rose-800 bg-rose-500/10">
                        {row.badgeTypeLabel}
                      </span>
                    </TableCell>
                    <TableCell className="text-center font-mono uppercase text-xs">
                      {row.ansarId || "—"}
                    </TableCell>
                    <TableCell className="text-center font-mono uppercase text-xs">
                      {row.codeNo || "—"}
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <span className="font-medium text-foreground">{row.name}</span>
                        {isAssistant && (
                          <Badge variant="outline" className="border-amber-600 text-amber-700 bg-amber-50 text-[10px] py-0">
                            সহকারী লিডার
                          </Badge>
                        )}
                      </div>
                    </TableCell>
                    <TableCell className="text-center font-mono text-xs">
                      {row.phone ? formatBangladeshiPhone(row.phone) : "—"}
                    </TableCell>
                    <TableCell className="text-sm text-muted-foreground">
                      {row.fatherName || "—"}
                    </TableCell>
                    <TableCell className="text-sm text-muted-foreground">
                      {row.motherName || "—"}
                    </TableCell>
                    <TableCell className="text-center text-muted-foreground text-xs italic">
                      [ফাঁকা ঘর]
                    </TableCell>
                    <TableCell className="text-center text-muted-foreground text-xs italic">
                      [ফাঁকা ঘর]
                    </TableCell>
                  </TableRow>
                );
              })
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
