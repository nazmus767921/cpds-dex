import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";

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
import { ArrowLeftIcon } from "@/lib/icons";
import { getCurrentActor } from "@/server/auth";
import { assertAuthenticatedActor } from "@/server/authorization";
import { hasPermission } from "@/domain/authorization";
import { getCachedImportBatchById } from "@/server/cache/queries";
import type { RowIssue } from "@/domain/imports/row-validator";
import { SetBreadcrumbTitle } from "@/components/layout/breadcrumb-context";
import { getServerTranslation } from "@/lib/i18n/server";
import {
  ImportBatchDetailClient,
  type ImportBatchDetailDTO,
  type ImportBatchRowDTO,
} from "@/features/imports/components/import-batch-detail-client";
import { cn } from "@/lib/utils";

interface PageProps {
  params: Promise<{ id: string }>;
}

function ImportBatchDetailSkeleton() {
  return (
    <div className="space-y-4 pb-8" aria-busy="true" aria-label="ইম্পোর্ট বিবরণ লোড হচ্ছে">
      <div className="command-sheet">
        {/* Header Skeleton */}
        <div className="command-sheet-header gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <Link
              href="/imports"
              className={cn(
                buttonVariants({ variant: "outline", size: "sm" }),
                "shrink-0 gap-1.5"
              )}
            >
              <ArrowLeftIcon className="size-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">হিস্টোরিতে ফিরুন</span>
            </Link>
            <div className="space-y-1.5">
              <div className="flex items-center gap-2">
                <Skeleton className="h-5 w-48 rounded-sm" />
                <Skeleton className="h-5 w-20 rounded-sm" />
              </div>
              <Skeleton className="h-3 w-44 rounded-sm" />
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Skeleton className="h-8 w-24 rounded-md" />
            <Skeleton className="h-8 w-36 rounded-md" />
          </div>
        </div>

        {/* 5-Column Fused KPI Strip Skeleton */}
        <div className="grid grid-cols-2 sm:grid-cols-5 border-b border-border divide-y sm:divide-y-0 sm:divide-x divide-border">
          {[0, 1, 2, 3, 4].map((idx) => (
            <div key={idx} className="px-3.5 py-3 space-y-2">
              <Skeleton className="h-3 w-20 rounded-sm" />
              <Skeleton className="h-7 w-12 rounded-sm" />
            </div>
          ))}
        </div>

        {/* Toolbar Skeleton */}
        <div className="command-sheet-toolbar">
          <div className="flex items-center gap-1.5">
            {[0, 1, 2, 3].map((i) => (
              <Skeleton key={i} className="h-6 w-16 rounded-sm" />
            ))}
          </div>
          <Skeleton className="h-8 w-full sm:w-64 rounded-md" />
        </div>

        {/* Hairline Table Skeleton */}
        <Table>
          <TableHeader>
            <TableRow className="hover:bg-transparent">
              <TableHead className="w-12 text-right">#</TableHead>
              <TableHead className="w-28">
                <Skeleton className="h-3.5 w-14 rounded-sm" />
              </TableHead>
              <TableHead>
                <Skeleton className="h-3.5 w-24 rounded-sm" />
              </TableHead>
              <TableHead>
                <Skeleton className="h-3.5 w-20 rounded-sm" />
              </TableHead>
              <TableHead>
                <Skeleton className="h-3.5 w-20 rounded-sm" />
              </TableHead>
              <TableHead>
                <Skeleton className="h-3.5 w-16 rounded-sm" />
              </TableHead>
              <TableHead className="w-28">
                <Skeleton className="h-3.5 w-20 rounded-sm" />
              </TableHead>
              <TableHead>
                <Skeleton className="h-3.5 w-28 rounded-sm" />
              </TableHead>
              <TableHead className="w-12" />
            </TableRow>
          </TableHeader>
          <TableBody>
            {[1, 2, 3, 4, 5].map((i) => (
              <TableRow key={i}>
                <TableCell className="text-right">
                  <Skeleton className="h-3.5 w-5 ml-auto rounded-sm" />
                </TableCell>
                <TableCell>
                  <Skeleton className="h-5 w-16 rounded-sm" />
                </TableCell>
                <TableCell>
                  <Skeleton className="h-4 w-32 rounded-sm" />
                </TableCell>
                <TableCell>
                  <Skeleton className="h-3.5 w-24 rounded-sm" />
                </TableCell>
                <TableCell>
                  <Skeleton className="h-3.5 w-24 rounded-sm" />
                </TableCell>
                <TableCell>
                  <Skeleton className="h-3.5 w-14 rounded-sm" />
                </TableCell>
                <TableCell>
                  <Skeleton className="h-4 w-16 rounded-sm" />
                </TableCell>
                <TableCell>
                  <Skeleton className="h-3.5 w-28 rounded-sm" />
                </TableCell>
                <TableCell className="text-center">
                  <Skeleton className="h-6 w-6 mx-auto rounded-sm" />
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>

        <div className="command-sheet-footer font-mono tabular-nums">
          <Skeleton className="h-3.5 w-36 rounded-sm" />
          <Skeleton className="h-3.5 w-48 rounded-sm" />
        </div>
      </div>
    </div>
  );
}

async function ImportBatchDetailLoader({ params }: PageProps) {
  const actor = await getCurrentActor();
  const verifiedActor = assertAuthenticatedActor(actor);
  const canManage = hasPermission(verifiedActor.role, "imports:manage");

  const { id } = await params;
  const [data, { t }] = await Promise.all([
    getCachedImportBatchById(id),
    getServerTranslation(),
  ]);

  if (!data) {
    notFound();
  }

  const { batch, rows } = data;

  const batchDto: ImportBatchDetailDTO = {
    id: batch.id,
    sourceFilename: batch.sourceFilename,
    status: batch.status,
    columnMapping:
      batch.columnMapping && typeof batch.columnMapping === "object"
        ? (batch.columnMapping as Record<string, string | null>)
        : null,
    totalRows: batch.totalRows,
    validRows: batch.validRows,
    warningRows: batch.warningRows,
    invalidRows: batch.invalidRows,
    duplicateRows: batch.duplicateRows,
    committedRows: batch.committedRows,
    createdAt:
      batch.createdAt instanceof Date
        ? batch.createdAt.toISOString()
        : String(batch.createdAt),
    committedAt: batch.committedAt
      ? batch.committedAt instanceof Date
        ? batch.committedAt.toISOString()
        : String(batch.committedAt)
      : null,
  };

  const rowDtos: ImportBatchRowDTO[] = rows.map((r) => ({
    id: r.id,
    rowNumber: r.rowNumber,
    validationState: r.validationState,
    mappedPayload:
      r.mappedPayload && typeof r.mappedPayload === "object"
        ? (r.mappedPayload as Record<string, string | null | undefined>)
        : {},
    rawPayload:
      r.rawPayload && typeof r.rawPayload === "object"
        ? (r.rawPayload as Record<string, string | null | undefined>)
        : {},
    issues: Array.isArray(r.issues) ? (r.issues as RowIssue[]) : [],
    committedPersonId: r.committedPersonId ?? null,
  }));

  return (
    <>
      <SetBreadcrumbTitle
        title={batch.sourceFilename || t.imports.viewBatchAction}
        segment={id}
      />
      <ImportBatchDetailClient
        batch={batchDto}
        rows={rowDtos}
        canManage={canManage}
      />
    </>
  );
}

export default function ImportBatchDetailPage(props: PageProps) {
  return (
    <Suspense fallback={<ImportBatchDetailSkeleton />}>
      <ImportBatchDetailLoader {...props} />
    </Suspense>
  );
}
