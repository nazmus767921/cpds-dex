import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, CheckCircle2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Skeleton } from "@/components/ui/skeleton";
import { getCurrentActor } from "@/server/auth";
import { assertAuthenticatedActor } from "@/server/authorization";
import { getCachedImportBatchById } from "@/server/cache/queries";
import type { ImportBatchStatus } from "@/server/db/schema/imports";
import type { RowIssue } from "@/domain/imports/row-validator";
import { SetBreadcrumbTitle } from "@/components/layout/breadcrumb-context";
import { getServerTranslation } from "@/lib/i18n/server";
import { enToBnDigits } from "@/domain/reports/badge-type-mapper";

interface PageProps {
  params: Promise<{ id: string }>;
}

function ImportBatchDetailSkeleton() {
  return (
    <div className="space-y-6 max-w-5xl" aria-busy="true" aria-label="ইম্পোর্ট বিবরণ লোড হচ্ছে">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Link
            href="/imports"
            className={buttonVariants({ variant: "outline", size: "sm" })}
          >
            <ArrowLeft className="h-4 w-4 mr-2" />
            ইম্পোর্ট হিস্টরিতে ফিরুন
          </Link>
          <div className="space-y-1.5">
            <div className="flex items-center gap-2">
              <Skeleton className="h-6 w-48 rounded-sm" />
              <Skeleton className="h-5 w-20 rounded-md" />
            </div>
            <Skeleton className="h-3.5 w-56 rounded-sm" />
          </div>
        </div>
      </div>

      {/* Unified 5-Column Hairline Metrics Strip matching live Card */}
      <Card className="shadow-none">
        <CardContent className="p-4 sm:p-5 grid grid-cols-2 sm:grid-cols-5 gap-y-4 sm:gap-y-0 sm:divide-x sm:divide-border">
          {[0, 1, 2, 3, 4].map((idx) => (
            <div
              key={idx}
              className={idx === 0 ? "sm:pr-4" : idx === 4 ? "sm:pl-4" : "sm:px-4"}
            >
              <Skeleton className="h-3.5 w-20 rounded-sm" />
              <Skeleton className="h-7 w-12 mt-1.5 rounded-sm" />
            </div>
          ))}
        </CardContent>
      </Card>

      {/* Rows Table Card Skeleton */}
      <Card className="shadow-none">
        <CardHeader className="space-y-1.5">
          <Skeleton className="h-5 w-44 rounded-sm" />
          <Skeleton className="h-3.5 w-64 rounded-sm" />
        </CardHeader>
        <CardContent>
          <div className="border rounded-md overflow-hidden">
            <div className="h-10 border-b border-border bg-muted/40 px-3 flex items-center gap-4">
              <Skeleton className="h-3.5 w-8 rounded-sm" />
              <Skeleton className="h-3.5 w-16 rounded-sm" />
              <Skeleton className="h-3.5 w-32 rounded-sm" />
              <Skeleton className="h-3.5 w-20 rounded-sm" />
              <Skeleton className="h-3.5 w-24 rounded-sm" />
              <Skeleton className="h-3.5 w-20 rounded-sm" />
            </div>
            <div className="divide-y divide-border">
              {[1, 2, 3, 4, 5, 6].map((i) => (
                <div key={i} className="h-11 px-3 flex items-center gap-4">
                  <Skeleton className="h-3.5 w-8 rounded-sm" />
                  <Skeleton className="h-5 w-16 rounded-md" />
                  <Skeleton className="h-4 w-36 rounded-sm" />
                  <Skeleton className="h-3.5 w-20 rounded-sm" />
                  <Skeleton className="h-3.5 w-24 rounded-sm" />
                  <Skeleton className="h-3.5 w-20 rounded-sm" />
                </div>
              ))}
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

async function ImportBatchDetailLoader({ params }: PageProps) {
  const actor = await getCurrentActor();
  assertAuthenticatedActor(actor);

  const { id } = await params;
  const [data, { t }] = await Promise.all([
    getCachedImportBatchById(id),
    getServerTranslation(),
  ]);

  if (!data) {
    notFound();
  }

  const { batch, rows } = data;

  const getStatusBadge = (status: ImportBatchStatus) => {
    switch (status) {
      case "committed":
        return <Badge variant="success">{t.imports.statusCommitted}</Badge>;
      case "validated":
        return <Badge variant="info">{t.imports.statusValidated}</Badge>;
      case "staged":
        return <Badge variant="outline">{t.imports.statusStaged}</Badge>;
      case "cancelled":
        return <Badge variant="secondary">{t.imports.statusCancelled}</Badge>;
      case "failed":
        return <Badge variant="destructive">{t.imports.statusFailed}</Badge>;
      default:
        return <Badge variant="outline">{status}</Badge>;
    }
  };

  const getRowStateBadge = (state: string) => {
    switch (state) {
      case "valid":
        return <Badge variant="success">{t.imports.filterValid}</Badge>;
      case "warning":
        return <Badge variant="warning">{t.imports.warningRowsMetric}</Badge>;
      case "duplicate":
        return <Badge variant="destructive">{t.imports.duplicateRowsMetric}</Badge>;
      case "invalid":
        return <Badge variant="destructive">{t.imports.invalidRowsMetric}</Badge>;
      default:
        return <Badge variant="outline">{state}</Badge>;
    }
  };

  return (
    <div className="space-y-6 max-w-5xl">
      <SetBreadcrumbTitle title={batch.sourceFilename || t.imports.viewBatchAction} segment={id} />
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Link
            href="/imports"
            className={buttonVariants({ variant: "outline", size: "sm" })}
          >
            <ArrowLeft className="h-4 w-4 mr-2" />
            {t.imports.backToHistory}
          </Link>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl font-semibold text-foreground">{batch.sourceFilename}</h1>
              {getStatusBadge(batch.status)}
            </div>
            <p className="text-xs text-muted-foreground mt-0.5">
              {t.imports.uploadedAt} {new Date(batch.createdAt).toLocaleString("bn-BD")}
              {batch.committedAt && ` • ${t.imports.committedAt} ${new Date(batch.committedAt).toLocaleString("bn-BD")}`}
            </p>
          </div>
        </div>
      </div>

      {/* Unified 5-Column Hairline Metrics Strip */}
      <Card>
        <CardContent className="p-4 sm:p-5 grid grid-cols-2 sm:grid-cols-5 gap-y-4 sm:gap-y-0 sm:divide-x sm:divide-border">
          <div className="sm:pr-4">
            <span className="text-xs text-muted-foreground font-medium block">{t.imports.totalRowsMetric}</span>
            <span className="text-2xl font-semibold font-mono tabular-nums mt-1 block">{enToBnDigits(batch.totalRows)}</span>
          </div>
          <div className="sm:px-4">
            <span className="text-xs text-muted-foreground font-medium block">{t.imports.validRowsMetric}</span>
            <span className="text-2xl font-semibold font-mono text-[var(--status-success)] tabular-nums mt-1 block">
              {enToBnDigits(batch.validRows)}
            </span>
          </div>
          <div className="sm:px-4">
            <span className="text-xs text-muted-foreground font-medium block">{t.imports.warningRowsMetric}</span>
            <span className="text-2xl font-semibold font-mono text-[var(--status-warning)] tabular-nums mt-1 block">
              {enToBnDigits(batch.warningRows)}
            </span>
          </div>
          <div className="sm:px-4">
            <span className="text-xs text-muted-foreground font-medium block">{t.imports.errorDuplicateMetric}</span>
            <span className="text-2xl font-semibold font-mono text-[var(--status-danger)] tabular-nums mt-1 block">
              {enToBnDigits(batch.invalidRows + batch.duplicateRows)}
            </span>
          </div>
          <div className="sm:pl-4">
            <span className="text-xs text-muted-foreground font-medium block">{t.imports.committedPersonnelMetric}</span>
            <span className="text-2xl font-semibold font-mono text-primary tabular-nums mt-1 block">
              {enToBnDigits(batch.committedRows)}
            </span>
          </div>
        </CardContent>
      </Card>

      {/* Rows Table */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">{t.imports.batchAllRowsTitle.replace("{count}", enToBnDigits(rows.length))}</CardTitle>
          <CardDescription className="text-xs">
            {t.imports.batchAllRowsDesc}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="border rounded-md overflow-x-auto max-h-[500px]">
            <Table>
              <TableHeader className="sticky top-0 bg-background z-10 shadow-xs">
                <TableRow>
                  <TableHead className="w-12 text-center">#</TableHead>
                  <TableHead className="w-24">{t.imports.previewColStatus}</TableHead>
                  <TableHead>{t.imports.previewColName}</TableHead>
                  <TableHead>{t.imports.previewColAnsarId}</TableHead>
                  <TableHead>{t.imports.previewColMobile}</TableHead>
                  <TableHead>{t.imports.previewColBadgeNo}</TableHead>
                  <TableHead>{t.imports.commitStatusCol}</TableHead>
                  <TableHead>{t.imports.previewColIssues}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {rows.map((r) => {
                  const mapped = (r.mappedPayload || {}) as Record<string, string>;
                  const issuesList = Array.isArray(r.issues) ? (r.issues as RowIssue[]) : [];

                  return (
                    <TableRow key={r.id}>
                      <TableCell className="text-center font-mono text-xs tabular-nums text-muted-foreground">
                        {enToBnDigits(r.rowNumber)}
                      </TableCell>
                      <TableCell>{getRowStateBadge(r.validationState)}</TableCell>
                      <TableCell className="font-medium text-sm">
                        {mapped.name || <span className="text-muted-foreground italic">-</span>}
                      </TableCell>
                      <TableCell className="font-mono text-xs">
                        {mapped.ansar_id || "-"}
                      </TableCell>
                      <TableCell className="font-mono text-xs">
                        {mapped.phone || "-"}
                      </TableCell>
                      <TableCell className="font-mono text-xs">
                        {mapped.badge_no_original || "-"}
                      </TableCell>
                      <TableCell>
                        {r.committedPersonId ? (
                          <Badge variant="outline" className="text-[var(--status-success)] border-[var(--status-success-border)] bg-[var(--status-success-bg)]">
                            {t.imports.savedBadge}
                          </Badge>
                        ) : (
                          <span className="text-xs text-muted-foreground">{t.imports.notSavedBadge}</span>
                        )}
                      </TableCell>
                      <TableCell className="text-xs">
                        {issuesList.length > 0 ? (
                          <ul className="list-disc list-inside text-[var(--status-danger)] space-y-0.5">
                            {issuesList.map((issue, idx) => (
                              <li key={idx}>{issue.message_bn}</li>
                            ))}
                          </ul>
                        ) : (
                          <span className="text-[var(--status-success)] flex items-center gap-1">
                            <CheckCircle2 className="h-3.5 w-3.5 inline" /> {t.imports.validDataBadge}
                          </span>
                        )}
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

export default function ImportBatchDetailPage(props: PageProps) {
  return (
    <Suspense fallback={<ImportBatchDetailSkeleton />}>
      <ImportBatchDetailLoader {...props} />
    </Suspense>
  );
}
