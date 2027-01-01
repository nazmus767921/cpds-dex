import { Suspense } from "react";
import Link from "next/link";

import { getCurrentActor } from "@/server/auth";
import { assertAuthenticatedActor } from "@/server/authorization";
import { hasPermission } from "@/domain/authorization";
import { getCachedImportBatches } from "@/server/cache/queries";
import { ImportHistoryTable } from "@/features/imports/components/import-history-table";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { AddCircleIcon } from "@/lib/icons";
import { cn } from "@/lib/utils";

export const metadata = {
  title: "ইম্পোর্ট হিস্টরি | CPDS DEX",
  description: "ফাইল ও ডেটা ইম্পোর্ট হিস্টরি এবং অবস্থা পর্যালোচনা",
};

function ImportHistorySkeleton() {
  return (
    <div className="command-sheet" aria-busy="true" aria-label="ইম্পোর্ট হিস্টরি লোড হচ্ছে">
      <div className="command-sheet-header">
        <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-0.5 min-w-0">
          <h1 className="text-base sm:text-[17px] font-semibold text-foreground leading-snug">
            ইম্পোর্ট হিস্টরি
          </h1>
          <Badge variant="secondary" className="font-mono tabular-nums">
            <Skeleton className="h-3.5 w-5 inline-block align-middle" />
          </Badge>
          <span className="hidden md:inline text-xs text-muted-foreground">
            · ফাইল ও ডেটা ইম্পোর্ট হিস্টরি এবং অবস্থা পর্যালোচনা
          </span>
        </div>
        <Link
          href="/imports/new"
          className={cn(buttonVariants({ variant: "default", size: "sm" }), "gap-1.5")}
        >
          <AddCircleIcon className="size-3.5" />
          ফাইল থেকে আনুন
        </Link>
      </div>

      <Table>
        <TableHeader>
          <TableRow className="hover:bg-transparent">
            <TableHead>ফাইলের নাম</TableHead>
            <TableHead className="w-32">অবস্থা</TableHead>
            <TableHead className="w-28 text-right">মোট সারি</TableHead>
            <TableHead className="w-28 text-right">সংরক্ষিত সারি</TableHead>
            <TableHead className="w-44">আপলোডের সময়</TableHead>
            <TableHead className="w-16 text-center">পদক্ষেপ</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {[1, 2, 3, 4, 5].map((i) => (
            <TableRow key={i}>
              <TableCell>
                <Skeleton className="h-4 w-44 rounded-sm" />
              </TableCell>
              <TableCell>
                <Skeleton className="h-5 w-20 rounded-md" />
              </TableCell>
              <TableCell className="text-right">
                <Skeleton className="h-4 w-12 ml-auto rounded-sm" />
              </TableCell>
              <TableCell className="text-right">
                <Skeleton className="h-4 w-12 ml-auto rounded-sm" />
              </TableCell>
              <TableCell>
                <Skeleton className="h-4 w-32 rounded-sm" />
              </TableCell>
              <TableCell className="text-center">
                <Skeleton className="h-6 w-8 mx-auto rounded-sm" />
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>

      <div className="command-sheet-footer font-mono tabular-nums">
        <Skeleton className="h-3.5 w-44 rounded-sm" />
      </div>
    </div>
  );
}

async function ImportHistoryLoader() {
  const [actor, { batches }] = await Promise.all([
    getCurrentActor(),
    getCachedImportBatches(50),
  ]);

  const verifiedActor = assertAuthenticatedActor(actor);
  const canImport = hasPermission(verifiedActor.role, "imports:manage");

  return <ImportHistoryTable batches={batches} canImport={canImport} />;
}

export default function ImportsPage() {
  return (
    <Suspense fallback={<ImportHistorySkeleton />}>
      <ImportHistoryLoader />
    </Suspense>
  );
}
