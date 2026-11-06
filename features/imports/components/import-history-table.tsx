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

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between">
        <div>
          <CardTitle>{t.imports.title}</CardTitle>
          <CardDescription>
            {t.imports.description}
          </CardDescription>
        </div>
        {canImport && (
          <Link href="/imports/new" className={buttonVariants({ variant: "default" })}>
            <PlusCircle className="h-4 w-4 mr-2" />
            {t.nav.importFromFile}
          </Link>
        )}
      </CardHeader>
      <CardContent>
        <div className="border rounded-md overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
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
                  <TableRow key={b.id}>
                    <TableCell className="font-medium flex items-center gap-2">
                      <FileSpreadsheet className="h-4 w-4 text-primary shrink-0" />
                      <span className="truncate max-w-[200px] sm:max-w-xs">{b.sourceFilename}</span>
                    </TableCell>
                    <TableCell>{getStatusBadge(b.status)}</TableCell>
                    <TableCell className="text-right font-mono text-xs tabular-nums">
                      {enToBnDigits(b.totalRows)}
                    </TableCell>
                    <TableCell className="text-right font-mono text-xs tabular-nums text-emerald-600 font-semibold">
                      {enToBnDigits(b.committedRows)}
                    </TableCell>
                    <TableCell className="text-xs text-muted-foreground">
                      {new Date(b.createdAt).toLocaleString("bn-BD")}
                    </TableCell>
                    <TableCell className="text-center">
                      <Link
                        href={`/imports/${b.id}`}
                        title={t.imports.viewBatchAction}
                        className={buttonVariants({ variant: "ghost", size: "icon-sm" })}
                      >
                        <Eye className="h-4 w-4" />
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
