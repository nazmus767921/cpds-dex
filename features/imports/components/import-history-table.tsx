"use client";

import Link from "next/link";
import { Eye, FileSpreadsheet, PlusCircle } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import type { ImportBatchStatus } from "@/server/db/schema";
import { EmptyState } from "@/components/ui/empty-state";

export interface BatchItem {
  id: string;
  sourceFilename: string;
  status: ImportBatchStatus;
  totalRows: number;
  committedRows: number;
  createdAt: Date;
  committedAt: Date | null;
}

interface ImportHistoryTableProps {
  batches: BatchItem[];
  canImport: boolean;
}

export function ImportHistoryTable({ batches, canImport }: ImportHistoryTableProps) {
  const getStatusBadge = (status: ImportBatchStatus) => {
    switch (status) {
      case "committed":
        return <Badge className="bg-emerald-600 hover:bg-emerald-700">কমিট সম্পন্ন</Badge>;
      case "validated":
        return <Badge className="bg-blue-600 hover:bg-blue-700">যাচাইকৃত</Badge>;
      case "staged":
        return <Badge variant="outline">ড্রাফট / অপেক্ষমাণ</Badge>;
      case "cancelled":
        return <Badge variant="secondary">বাতিলকৃত</Badge>;
      case "failed":
        return <Badge variant="destructive">ব্যর্থ</Badge>;
      default:
        return <Badge variant="outline">{status}</Badge>;
    }
  };

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between">
        <div>
          <CardTitle>ইম্পোর্ট হিস্টরি</CardTitle>
          <CardDescription>
            পূর্ববর্তী সকল এক্সেল বা সিএসভি ফাইল আপলোড ও ব্যাচ প্রক্রিয়াকরণের তথ্য
          </CardDescription>
        </div>
        {canImport && (
          <Link href="/imports/new" className={buttonVariants({ variant: "default" })}>
            <PlusCircle className="h-4 w-4 mr-2" />
            ফাইল থেকে আনুন
          </Link>
        )}
      </CardHeader>
      <CardContent>
        <div className="border rounded-md overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>ফাইলের নাম</TableHead>
                <TableHead>অবস্থা</TableHead>
                <TableHead className="text-right">মোট সারি</TableHead>
                <TableHead className="text-right">কমিটকৃত</TableHead>
                <TableHead>আপলোডের সময়</TableHead>
                <TableHead className="text-center w-20">অ্যাকশন</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {batches.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} className="p-4 text-center">
                    <EmptyState
                      icon={FileSpreadsheet}
                      title="এখনো কোনো ফাইল ইম্পোর্ট করা হয়নি"
                      description="এক্সেল বা সিএসভি ফাইল থেকে সহজে আনসারদের ডাটাবেজে অন্তর্ভুক্ত করুন।"
                      action={
                        canImport
                          ? {
                              label: "ফাইল থেকে তালিকা আনুন",
                              href: "/imports/new",
                              icon: FileSpreadsheet,
                            }
                          : undefined
                      }
                      className="border-0 shadow-none py-6"
                    />
                  </TableCell>
                </TableRow>
              ) : (
                batches.map((b) => (
                  <TableRow key={b.id}>
                    <TableCell className="font-medium flex items-center gap-2">
                      <FileSpreadsheet className="h-4 w-4 text-primary shrink-0" />
                      <span className="truncate max-w-[200px] sm:max-w-xs">{b.sourceFilename}</span>
                    </TableCell>
                    <TableCell>{getStatusBadge(b.status)}</TableCell>
                    <TableCell className="text-right font-mono text-xs tabular-nums">
                      {b.totalRows}
                    </TableCell>
                    <TableCell className="text-right font-mono text-xs tabular-nums text-emerald-600 font-semibold">
                      {b.committedRows}
                    </TableCell>
                    <TableCell className="text-xs text-muted-foreground">
                      {new Date(b.createdAt).toLocaleString("bn-BD")}
                    </TableCell>
                    <TableCell className="text-center">
                      <Link
                        href={`/imports/${b.id}`}
                        title="বিস্তারিত দেখুন"
                        className={buttonVariants({ variant: "ghost", size: "icon-sm" })}
                      >
                        <Eye className="h-4 w-4" />
                        <span className="sr-only">বিস্তারিত দেখুন</span>
                      </Link>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>
      </CardContent>
    </Card>
  );
}
