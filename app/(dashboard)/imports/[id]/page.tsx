import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { ArrowLeft, CheckCircle2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Skeleton } from "@/components/ui/skeleton";
import { getCurrentActor } from "@/server/auth";
import { assertAuthenticatedActor } from "@/server/authorization";
import { getImportBatch } from "@/features/imports/services/import-service";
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
    <div className="space-y-6" aria-busy="true" aria-label="ইম্পোর্ট বিবরণ লোড হচ্ছে">
      <div className="flex items-center gap-3">
        <Skeleton className="size-9 rounded-md" />
        <div className="space-y-2">
          <Skeleton className="h-7 w-48" />
          <Skeleton className="h-4 w-32" />
        </div>
      </div>
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        {[1, 2, 3, 4].map((i) => (
          <Card key={i} className="bg-card border-border shadow-none">
            <CardContent className="p-4 space-y-2">
              <Skeleton className="h-4 w-16" />
              <Skeleton className="h-7 w-12" />
            </CardContent>
          </Card>
        ))}
      </div>
      <Card className="bg-card border-border shadow-none">
        <CardContent className="p-6 space-y-4">
          <Skeleton className="h-6 w-36" />
          <Skeleton className="h-48 w-full" />
        </CardContent>
      </Card>
    </div>
  );
}

async function ImportBatchDetailLoader({ params }: PageProps) {
  await connection();
  const actor = await getCurrentActor();
  assertAuthenticatedActor(actor);

  const { id } = await params;
  const [data, { t }] = await Promise.all([
    getImportBatch(id),
    getServerTranslation(),
  ]);

  if (!data) {
    notFound();
  }

  const { batch, rows } = data;

  const getStatusBadge = (status: ImportBatchStatus) => {
    switch (status) {
      case "committed":
        return <Badge className="bg-emerald-600 hover:bg-emerald-700">{t.imports.statusCommitted}</Badge>;
      case "validated":
        return <Badge className="bg-blue-600 hover:bg-blue-700">{t.imports.statusValidated}</Badge>;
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
        return <Badge className="bg-emerald-600 hover:bg-emerald-700">{t.imports.filterValid}</Badge>;
      case "warning":
        return <Badge className="bg-amber-500 hover:bg-amber-600">{t.imports.warningRowsMetric}</Badge>;
      case "duplicate":
        return <Badge variant="destructive">{t.imports.duplicateRowsMetric}</Badge>;
      case "invalid":
        return <Badge variant="destructive">{t.imports.invalidRowsMetric}</Badge>;
      default:
        return <Badge variant="outline">{state}</Badge>;
    }
  };

  return (
    <div className="space-y-6">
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

      {/* Metrics */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
        <Card className="p-4">
          <span className="text-xs text-muted-foreground font-medium block">{t.imports.totalRowsMetric}</span>
          <span className="text-2xl font-bold tabular-nums">{enToBnDigits(batch.totalRows)}</span>
        </Card>
        <Card className="p-4 border-emerald-200 dark:border-emerald-900 bg-emerald-50/20">
          <span className="text-xs text-emerald-800 dark:text-emerald-400 font-medium block">{t.imports.validRowsMetric}</span>
          <span className="text-2xl font-bold text-emerald-700 dark:text-emerald-400 tabular-nums">
            {enToBnDigits(batch.validRows)}
          </span>
        </Card>
        <Card className="p-4 border-amber-200 dark:border-amber-900 bg-amber-50/20">
          <span className="text-xs text-amber-800 dark:text-amber-400 font-medium block">{t.imports.warningRowsMetric}</span>
          <span className="text-2xl font-bold text-amber-700 dark:text-amber-400 tabular-nums">
            {enToBnDigits(batch.warningRows)}
          </span>
        </Card>
        <Card className="p-4 border-red-200 dark:border-red-900 bg-red-50/20">
          <span className="text-xs text-red-800 dark:text-red-400 font-medium block">{t.imports.errorDuplicateMetric}</span>
          <span className="text-2xl font-bold text-red-700 dark:text-red-400 tabular-nums">
            {enToBnDigits(batch.invalidRows + batch.duplicateRows)}
          </span>
        </Card>
        <Card className="p-4 bg-muted/40">
          <span className="text-xs text-muted-foreground font-medium block">{t.imports.committedPersonnelMetric}</span>
          <span className="text-2xl font-bold text-emerald-600 tabular-nums">
            {enToBnDigits(batch.committedRows)}
          </span>
        </Card>
      </div>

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
                          <Badge variant="outline" className="text-emerald-600 border-emerald-300">
                            {t.imports.savedBadge}
                          </Badge>
                        ) : (
                          <span className="text-xs text-muted-foreground">{t.imports.notSavedBadge}</span>
                        )}
                      </TableCell>
                      <TableCell className="text-xs">
                        {issuesList.length > 0 ? (
                          <ul className="list-disc list-inside text-red-600 space-y-0.5">
                            {issuesList.map((issue, idx) => (
                              <li key={idx}>{issue.message_bn}</li>
                            ))}
                          </ul>
                        ) : (
                          <span className="text-emerald-600 flex items-center gap-1">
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
