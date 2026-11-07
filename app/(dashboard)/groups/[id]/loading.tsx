import {
  ArrowLeft,
  FileSpreadsheet,
  IdCard,
  MoreHorizontal,
  Search,
  ShieldCheck,
  UserCheck,
  UserPlus,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

export default function GroupDetailLoading() {
  return (
    <div
      className="flex-1 min-w-0 w-full flex flex-col gap-3 h-full min-h-0 animate-in fade-in-50 duration-150"
      aria-busy="true"
      aria-label="গ্রুপ বিস্তারিত লোড হচ্ছে"
    >
      {/* ① Group Header Card */}
      <div className="shrink-0 rounded-lg border border-border bg-card p-4 sm:p-5 space-y-3.5 shadow-none">
        <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
          {/* Leader Title & Badge */}
          <div className="flex items-start gap-3">
            <Button
              variant="outline"
              size="sm"
              disabled
              className="h-9 w-9 p-0 shrink-0 mt-0.5"
            >
              <ArrowLeft className="h-4 w-4" />
            </Button>
            <div className="space-y-1.5">
              <div className="flex items-center gap-2 flex-wrap">
                <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-foreground flex items-center gap-2">
                  <span>গ্রুপ লিডার:</span>
                  <Skeleton className="h-7 w-44 rounded-sm inline-block align-middle" />
                </h1>
                <Badge
                  variant="outline"
                  className="font-mono text-xs bg-amber-500/10 text-amber-700 dark:text-amber-400 border-amber-500/30 font-semibold tabular-nums"
                >
                  ব্যাজ: <Skeleton className="h-3 w-10 inline-block align-middle ml-1" />
                </Badge>
              </div>

              {/* Assistant Leader info strip */}
              <div className="flex items-center gap-2 flex-wrap text-xs text-muted-foreground">
                <span className="font-medium text-foreground inline-flex items-center gap-1">
                  <ShieldCheck className="size-3.5 text-primary" />
                  <span>সহকারী গ্রুপ লিডার:</span>
                  <Skeleton className="h-3.5 w-32 inline-block align-middle" />
                </span>
                <Badge variant="outline" className="font-mono text-[11px] py-0 h-4.5 tabular-nums">
                  ব্যাজ: <Skeleton className="h-3 w-8 inline-block align-middle ml-1" />
                </Badge>
              </div>
            </div>
          </div>

          {/* Action Toolbar */}
          <div className="flex items-center gap-2 self-start sm:self-center shrink-0">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-muted text-muted-foreground border border-border">
              <Skeleton className="h-3.5 w-16" />
            </span>

            <Button variant="outline" size="sm" disabled className="h-9 text-xs gap-1.5">
              <FileSpreadsheet className="size-3.5 text-emerald-600 dark:text-emerald-400" />
              <span>ডাউনলোড/প্রিন্ট</span>
            </Button>

            <Button size="sm" disabled className="gap-1.5 font-semibold text-xs sm:text-sm h-9">
              <UserPlus className="h-4 w-4" />
              <span>আনসার যোগ করুন</span>
            </Button>

            <Button variant="outline" size="icon" disabled className="h-9 w-9">
              <MoreHorizontal className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </div>

      {/* ② On-Site Express Check-In Queue Bar */}
      <div className="shrink-0 rounded-lg border border-border bg-card p-2 sm:p-2.5">
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
          <div className="relative flex-1">
            <Input
              disabled
              placeholder="আনসার আইডি দিন (যেমন: 123456 বা ANS-123)..."
              className="text-base sm:text-sm h-9 bg-card"
            />
          </div>
          <Button disabled size="sm" className="h-9 gap-1.5 shrink-0">
            <UserCheck className="size-3.5" />
            <span>যুক্ত করুন</span>
          </Button>
        </div>
      </div>

      {/* ③ Full-Width Virtualized Ledger Table Shell */}
      <div className="flex-1 min-h-0 flex flex-col gap-3">
        {/* Search Bar & Total Members Count (Surgical dynamic digits) */}
        <div className="shrink-0 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
          <div className="relative w-full sm:w-72">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              disabled
              placeholder="রস্টার অনুসন্ধান করুন..."
              className="pl-9 text-base sm:text-sm h-9 bg-card"
            />
          </div>

          <div className="flex items-center justify-between sm:justify-end gap-3 text-sm text-muted-foreground font-medium shrink-0">
            <span>
              মোট আনসার:{" "}
              <span className="font-mono font-bold text-foreground tabular-nums">
                <Skeleton className="h-4 w-8 inline-block align-middle mx-1" />
              </span>{" "}
              জন
            </span>

            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled
              className="h-8 gap-1.5 text-xs font-semibold text-primary border-primary/30"
            >
              <IdCard className="h-3.5 w-3.5" />
              <span>ব্যাজ বণ্টন</span>
            </Button>
          </div>
        </div>

        {/* Real Table Shell with Static Column Headers */}
        <div className="flex-1 min-h-0 rounded-md border bg-card overflow-auto relative">
          <Table className="table-fixed min-w-[1050px] w-full">
            <TableHeader className="sticky top-0 z-20 bg-muted/95 border-b border-border shadow-2xs">
              <TableRow>
                <TableHead className="w-10 text-center px-1">
                  <span className="sr-only">ক্রম বিন্যাস</span>
                </TableHead>
                <TableHead className="w-16 text-center">ক্রমিক</TableHead>
                <TableHead className="w-28 text-center">ব্যাজ নং</TableHead>
                <TableHead className="w-24 text-center">ধরন</TableHead>
                <TableHead className="w-32 text-center">আইডি নং</TableHead>
                <TableHead className="w-28 text-center">কোড নং</TableHead>
                <TableHead className="w-48 text-left">নাম</TableHead>
                <TableHead className="w-36 text-center">মোবাইল নং</TableHead>
                <TableHead className="w-36 text-left">পিতা</TableHead>
                <TableHead className="w-36 text-left">মাতা</TableHead>
                <TableHead className="w-14 text-center">
                  <span className="sr-only">অ্যাকশন</span>
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody className="divide-y divide-border">
              {[1, 2, 3, 4, 5, 6, 7].map((i) => (
                <TableRow key={i} className="h-12">
                  <TableCell className="w-10 text-center px-1">
                    <Skeleton className="size-4 mx-auto rounded-sm" />
                  </TableCell>
                  <TableCell className="w-16 text-center">
                    <Skeleton className="h-4 w-6 mx-auto rounded-sm" />
                  </TableCell>
                  <TableCell className="w-28 text-center">
                    <Skeleton className="h-5 w-16 mx-auto rounded-md" />
                  </TableCell>
                  <TableCell className="w-24 text-center">
                    <Skeleton className="h-5 w-12 mx-auto rounded-md" />
                  </TableCell>
                  <TableCell className="w-32 text-center">
                    <Skeleton className="h-4 w-20 mx-auto rounded-sm" />
                  </TableCell>
                  <TableCell className="w-28 text-center">
                    <Skeleton className="h-4 w-16 mx-auto rounded-sm" />
                  </TableCell>
                  <TableCell className="w-48 text-left">
                    <Skeleton className="h-4 w-32 rounded-sm" />
                  </TableCell>
                  <TableCell className="w-36 text-center">
                    <Skeleton className="h-4 w-24 mx-auto rounded-sm" />
                  </TableCell>
                  <TableCell className="w-36 text-left">
                    <Skeleton className="h-4 w-24 rounded-sm" />
                  </TableCell>
                  <TableCell className="w-36 text-left">
                    <Skeleton className="h-4 w-24 rounded-sm" />
                  </TableCell>
                  <TableCell className="w-14 text-center">
                    <Skeleton className="size-4 mx-auto rounded-sm" />
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </div>
    </div>
  );
}
