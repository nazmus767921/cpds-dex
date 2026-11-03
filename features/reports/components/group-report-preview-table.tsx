"use client";

import { useState, useEffect } from "react";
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
import { InlineEditableCell } from "./inline-editable-cell";
import type { GroupReportRow } from "@/domain/reports/types";

interface GroupReportPreviewTableProps {
  rows: GroupReportRow[];
  canEdit?: boolean;
}

export function GroupReportPreviewTable({
  rows,
  canEdit = false,
}: GroupReportPreviewTableProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [tableRows, setTableRows] = useState<GroupReportRow[]>(rows);

  useEffect(() => {
    setTableRows(rows);
  }, [rows]);

  const handleCellUpdated = (
    personId: string,
    field: keyof GroupReportRow,
    newValue: string | null
  ) => {
    setTableRows((prev) =>
      prev.map((r) =>
        r.personId === personId ? { ...r, [field]: newValue } : r
      )
    );
  };

  const filteredRows = tableRows.filter((row) => {
    if (!searchQuery.trim()) return true;
    const query = searchQuery.toLowerCase().trim();
    return (
      row.name.toLowerCase().includes(query) ||
      (row.badgeNo && row.badgeNo.toLowerCase().includes(query)) ||
      (row.ansarId && row.ansarId.toLowerCase().includes(query)) ||
      (row.codeNo && row.codeNo.toLowerCase().includes(query)) ||
      (row.phone && row.phone.includes(query))
    );
  });

  return (
    <div className="space-y-4">
      {/* Search Bar & Edit Mode Indicator */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="relative w-full sm:w-80">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="নাম, ব্যাজ, আইডি বা কোড দিয়ে খুঁজুন..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-9 text-base sm:text-sm"
          />
        </div>
        <div className="flex items-center gap-3 text-sm text-muted-foreground font-medium">
          <span>
            মোট সদস্যঃ{" "}
            <span className="font-mono font-bold text-foreground">
              {tableRows.length}
            </span>{" "}
            জন
          </span>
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
              <TableHead className="w-36 text-center">মোবাইল নং</TableHead>
              <TableHead className="min-w-[140px]">পিতা</TableHead>
              <TableHead className="min-w-[140px]">মাতা</TableHead>
              <TableHead className="w-28 text-center">স্বাক্ষর</TableHead>
              <TableHead className="w-24 text-center">মন্তব্য</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filteredRows.length === 0 ? (
              <TableRow>
                <TableCell
                  colSpan={11}
                  className="h-24 text-center text-muted-foreground"
                >
                  কোনো রেকর্ড পাওয়া যায়নি।
                </TableCell>
              </TableRow>
            ) : (
              filteredRows.map((row) => {
                const isAssistant =
                  row.membershipRole === "assistant_group_leader";
                return (
                  <TableRow
                    key={row.personId}
                    className={
                      isAssistant
                        ? "bg-amber-500/5 hover:bg-amber-500/10 font-medium"
                        : undefined
                    }
                  >
                    {/* ক্র. নং (Non-editable, auto serial) */}
                    <TableCell className="text-center font-mono font-bold">
                      {row.serialNoBn}
                    </TableCell>

                    {/* ব্যাজ নং (Inline editable) */}
                    <TableCell className="text-center font-mono font-semibold">
                      <InlineEditableCell
                        personId={row.personId}
                        field="badgeNoOriginal"
                        value={row.badgeNo}
                        canEdit={canEdit}
                        align="center"
                        placeholder="নেই"
                        onSuccess={(newVal) =>
                          handleCellUpdated(row.personId, "badgeNo", newVal)
                        }
                      />
                    </TableCell>

                    {/* ধরন (Derived from designation/badge, non-editable) */}
                    <TableCell className="text-center">
                      <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-semibold text-rose-800 bg-rose-500/10">
                        {row.badgeTypeLabel}
                      </span>
                    </TableCell>

                    {/* আইডি নং (Inline editable) */}
                    <TableCell className="text-center font-mono uppercase text-xs">
                      <InlineEditableCell
                        personId={row.personId}
                        field="ansarId"
                        value={row.ansarId}
                        canEdit={canEdit}
                        align="center"
                        onSuccess={(newVal) =>
                          handleCellUpdated(row.personId, "ansarId", newVal)
                        }
                      />
                    </TableCell>

                    {/* কোড নং (Inline editable) */}
                    <TableCell className="text-center font-mono uppercase text-xs">
                      <InlineEditableCell
                        personId={row.personId}
                        field="codeNo"
                        value={row.codeNo}
                        canEdit={canEdit}
                        align="center"
                        onSuccess={(newVal) =>
                          handleCellUpdated(row.personId, "codeNo", newVal)
                        }
                      />
                    </TableCell>

                    {/* নাম ও ভূমিকা (Inline editable name) */}
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <InlineEditableCell
                          personId={row.personId}
                          field="fullName"
                          value={row.name}
                          canEdit={canEdit}
                          className="font-medium text-foreground"
                          onSuccess={(newVal) =>
                            handleCellUpdated(
                              row.personId,
                              "name",
                              newVal ?? ""
                            )
                          }
                        />
                        {isAssistant && (
                          <Badge
                            variant="outline"
                            className="border-amber-600 text-amber-700 bg-amber-50 text-[10px] py-0 shrink-0"
                          >
                            সহকারী লিডার
                          </Badge>
                        )}
                      </div>
                    </TableCell>

                    {/* মোবাইল নং (Inline editable) */}
                    <TableCell className="text-center font-mono text-xs">
                      <InlineEditableCell
                        personId={row.personId}
                        field="phone"
                        value={row.phone}
                        canEdit={canEdit}
                        align="center"
                        renderValue={(val) =>
                          val ? formatBangladeshiPhone(val) : "—"
                        }
                        onSuccess={(newVal) =>
                          handleCellUpdated(row.personId, "phone", newVal)
                        }
                      />
                    </TableCell>

                    {/* পিতা (Inline editable) */}
                    <TableCell className="text-sm text-muted-foreground">
                      <InlineEditableCell
                        personId={row.personId}
                        field="fatherName"
                        value={row.fatherName}
                        canEdit={canEdit}
                        onSuccess={(newVal) =>
                          handleCellUpdated(
                            row.personId,
                            "fatherName",
                            newVal
                          )
                        }
                      />
                    </TableCell>

                    {/* মাতা (Inline editable) */}
                    <TableCell className="text-sm text-muted-foreground">
                      <InlineEditableCell
                        personId={row.personId}
                        field="motherName"
                        value={row.motherName}
                        canEdit={canEdit}
                        onSuccess={(newVal) =>
                          handleCellUpdated(
                            row.personId,
                            "motherName",
                            newVal
                          )
                        }
                      />
                    </TableCell>

                    {/* স্বাক্ষর (Printed placeholder) */}
                    <TableCell className="text-center text-muted-foreground text-xs italic">
                      [ফাঁকা ঘর]
                    </TableCell>

                    {/* মন্তব্য (Printed placeholder) */}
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
