import { Suspense } from "react";
import { Metadata } from "next";

import { requireAuth } from "@/server/authorization";
import { hasPermission } from "@/domain/authorization";
import { getCachedDesignations } from "@/server/cache/queries";
import {
  DesignationsCatalogueClient,
  type DesignationItem,
} from "@/features/designations/components/designations-catalogue-client";
import { AddIcon } from "@/lib/icons";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

export const metadata: Metadata = {
  title: "পদবি ক্যাটালগ | CPDS DEX",
  description: "সাংগঠনিক পদবি ও ব্যাজের রঙ ব্যবস্থাপনা",
};

function DesignationsSkeleton() {
  return (
    <div className="command-sheet" aria-busy="true" aria-label="পদবি ক্যাটালগ লোড হচ্ছে">
      <div className="command-sheet-header">
        <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-0.5 min-w-0">
          <h1 className="text-base sm:text-[17px] font-semibold text-foreground leading-snug">
            পদবি ক্যাটালগ
          </h1>
          <Badge variant="secondary" className="font-mono tabular-nums">
            মোট: <Skeleton className="h-3.5 w-5 inline-block align-middle ml-1" />
          </Badge>
          <span className="hidden lg:inline text-xs text-muted-foreground">
            · সাংগঠনিক পদবি ও ব্যাজের রঙ ব্যবস্থাপনা
          </span>
        </div>

        <Button size="sm" disabled className="gap-1.5">
          <AddIcon className="size-3.5" />
          <span>সহকারী উপ-প্রধান যোগ</span>
        </Button>
      </div>

      <Table>
        <TableHeader>
          <TableRow className="hover:bg-transparent">
            <TableHead className="w-20 text-center">অগ্রাধিকার</TableHead>
            <TableHead className="w-24 text-center">অবস্থান</TableHead>
            <TableHead className="min-w-48">পদবির নাম</TableHead>
            <TableHead className="min-w-36">কোড</TableHead>
            <TableHead className="w-32 text-center">ব্যাজের ধরন</TableHead>
            <TableHead className="w-20 text-center">পদক্ষেপ</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <TableRow key={i}>
              <TableCell className="text-center">
                <Skeleton className="h-4 w-6 mx-auto rounded-sm" />
              </TableCell>
              <TableCell className="text-center">
                <Skeleton className="h-4 w-8 mx-auto rounded-sm" />
              </TableCell>
              <TableCell>
                <Skeleton className="h-4 w-40 rounded-sm" />
              </TableCell>
              <TableCell>
                <Skeleton className="h-3.5 w-28 rounded-sm" />
              </TableCell>
              <TableCell className="text-center">
                <Skeleton className="h-5 w-20 mx-auto rounded-md" />
              </TableCell>
              <TableCell className="text-center">
                <Skeleton className="h-6 w-8 mx-auto rounded-sm" />
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>

      <div className="command-sheet-footer">
        <Skeleton className="h-3.5 w-48 rounded-sm" />
      </div>
    </div>
  );
}

async function DesignationsLoader() {
  const actor = await requireAuth();
  const canManageSettings = hasPermission(actor.role, "settings:manage");
  const list = await getCachedDesignations();

  return (
    <DesignationsCatalogueClient
      initialDesignations={list as DesignationItem[]}
      canManageSettings={canManageSettings}
    />
  );
}

export default function DesignationsPage() {
  return (
    <Suspense fallback={<DesignationsSkeleton />}>
      <DesignationsLoader />
    </Suspense>
  );
}
