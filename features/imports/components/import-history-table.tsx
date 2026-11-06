"use client";

import Link from "next/link";
import { FileSpreadsheet, Eye, PlusCircle } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { EmptyState } from "@/components/ui/empty-state";
import type { ImportBatchStatus } from "@/server/db/schema/imports";
import { useI18n } from "@/lib/i18n";
import { enToBnDigits } from "@/domain/reports/badge-type-mapper";
import { cn } from "@/lib/utils";

export interface BatchItem {
  id: string;
  sourceFilename: string;
  status: ImportBatchStatus;
  totalRows: number;
  validRows: number;
  invalidRows: number;
  duplicateRows: number;
  committedRows: number;
  createdAt: Date | string;
}

interface ImportHistoryTableProps {
  batches: BatchItem[];
  canImport: boolean;
}

export function ImportHistoryTable({ batches, canImport }: ImportHistoryTableProps) {
  const { t } = useI18n();

  const getStatusBadge = (status: ImportBatchStatus) => {
    switch (status) {
      case "committed":
        return (
          <Badge className="bg-emerald-500/15 text-emerald-800 dark:text-emerald-300 border-emerald-500/25 font-medium">
            {t.imports.statusCommitted}
          </Badge>
        );
      case "validated":
        return (
          <Badge className="bg-blue-500/15 text-blue-800 dark:text-blue-300 border-blue-500/25 font-medium">
            {t.imports.statusValidated}
          </Badge>
        );
      case "staged":
        return <Badge variant="outline" className="font-medium">{t.imports.statusStaged}</Badge>;
      case "cancelled":
        return <Badge variant="secondary" className="font-medium">{t.imports.statusCancelled}</Badge>;
      case "failed":
        return <Badge variant="destructive" className="font-medium">{t.imports.statusFailed}</Badge>;
      default:
        return <Badge variant="outline">{status}</Badge>;
    }
  };

  return (
    <Card className="shadow-none border border-border">
      <CardHeader className="flex flex-row items-center justify-between pb-4">
        <div>
          <CardTitle className="text-base font-semibold text-foreground text-balance">
            {t.imports.title}
          </CardTitle>
          <CardDescription className="text-xs sm:text-sm text-pretty mt-0.5">
            {t.imports.description}
          </CardDescription>
        </div>
        {canImport && (
          <Link
            href="/imports/new"
            className={cn(buttonVariants({ variant: "default", size: "sm" }), "gap-2 active:scale-[0.96] transition-transform")}
          >
            <PlusCircle className="size-4" />
            {t.nav.importFromFile}
          </Link>
        )}
      </CardHeader>
      <CardContent>
        <div className="border border-border rounded-md overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow className="bg-muted/40 hover:bg-muted/40 h-11">
                <TableHead>{t.imports.colFileName}</TableHead>
                <TableHead>{t.common.status}</TableHead>
                <TableHead className="text-right">{t.imports.totalRowsMetric}</TableHead>
                <TableHead className="text-right">{t.imports.colCommittedRows}</TableHead>
                <TableHead>{t.imports.colUploadTime}</TableHead>
                <TableHead className="text-center w-20">{t.common.actions}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {batches.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} className="p-4 text-center">
                    <EmptyState
                      icon={FileSpreadsheet}
                      title={t.imports.emptyHistoryTitle}
                      description={t.imports.emptyHistoryDesc}
                      action={
                        canImport
                          ? {
                              label: t.nav.importFromFile,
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
                  <TableRow key={b.id} className="h-12 hover:bg-muted/30">
                    <TableCell className="font-medium flex items-center gap-2">
                      <FileSpreadsheet className="h-4 w-4 text-primary shrink-0" />
                      <span className="truncate max-w-[200px] sm:max-w-xs">{b.sourceFilename}</span>
                    </TableCell>
                    <TableCell>{getStatusBadge(b.status)}</TableCell>
                    <TableCell className="text-right font-mono text-xs tabular-nums">
                      {enToBnDigits(b.totalRows)}
                    </TableCell>
                    <TableCell className="text-right font-mono text-xs tabular-nums text-emerald-600 dark:text-emerald-400 font-semibold">
                      {enToBnDigits(b.committedRows)}
                    </TableCell>
                    <TableCell className="text-xs text-muted-foreground">
                      {new Date(b.createdAt).toLocaleString("bn-BD")}
                    </TableCell>
                    <TableCell className="text-center">
                      <Link
                        href={`/imports/${b.id}`}
                        title={t.imports.viewBatchAction}
                        className={cn(buttonVariants({ variant: "ghost", size: "icon-xs" }), "active:scale-[0.92] transition-transform")}
                      >
                        <Eye className="size-3.5" />
                        <span className="sr-only">{t.imports.viewBatchAction}</span>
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
