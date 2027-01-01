"use client";

import Link from "next/link";

import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { EmptyState } from "@/components/ui/empty-state";
import type { ImportBatchStatus } from "@/server/db/schema/imports";
import { useI18n } from "@/lib/i18n";
import { enToBnDigits } from "@/domain/reports/badge-type-mapper";
import { cn } from "@/lib/utils";
import { SpreadsheetIcon, EyeIcon, AddCircleIcon } from "@/lib/icons";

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
          <Badge className="bg-[var(--status-success-bg)] text-[var(--status-success)] border-[var(--status-success-border)] font-medium">
            {t.imports.statusCommitted}
          </Badge>
        );
      case "validated":
        return (
          <Badge className="bg-[var(--status-info-bg)] text-[var(--status-info)] border-[var(--status-info-border)] font-medium">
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

  const totalCommitted = batches.reduce((sum, b) => sum + (b.committedRows || 0), 0);

  return (
    <div className="command-sheet">
      <div className="command-sheet-header">
        <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-0.5 min-w-0">
          <h1 className="text-base sm:text-[17px] font-semibold text-foreground leading-snug">
            {t.imports.title}
          </h1>
          <Badge variant="secondary" className="font-mono tabular-nums">
            {enToBnDigits(batches.length)}
          </Badge>
          <span className="hidden md:inline text-xs text-muted-foreground">
            · {t.imports.description}
          </span>
        </div>
        {canImport && (
          <Link
            href="/imports/new"
            className={cn(buttonVariants({ variant: "default", size: "sm" }), "gap-1.5")}
          >
            <AddCircleIcon className="size-3.5" />
            {t.nav.importFromFile}
          </Link>
        )}
      </div>

      <Table>
        <TableHeader>
          <TableRow className="hover:bg-transparent">
            <TableHead>{t.imports.colFileName}</TableHead>
            <TableHead className="w-32">{t.common.status}</TableHead>
            <TableHead className="w-28 text-right">{t.imports.totalRowsMetric}</TableHead>
            <TableHead className="w-28 text-right">{t.imports.colCommittedRows}</TableHead>
            <TableHead className="w-44">{t.imports.colUploadTime}</TableHead>
            <TableHead className="w-16 text-center">{t.common.actions}</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {batches.length === 0 ? (
            <TableRow className="hover:bg-transparent border-0">
              <TableCell colSpan={6} className="border-0 p-0 text-center align-middle">
                <EmptyState
                  icon={SpreadsheetIcon}
                  title={t.imports.emptyHistoryTitle}
                  description={t.imports.emptyHistoryDesc}
                  action={
                    canImport
                      ? {
                          label: t.nav.importFromFile,
                          href: "/imports/new",
                          icon: SpreadsheetIcon,
                        }
                      : undefined
                  }
                  className="border-0 rounded-none bg-transparent shadow-none py-10"
                />
              </TableCell>
            </TableRow>
          ) : (
            batches.map((b) => (
              <TableRow key={b.id}>
                <TableCell className="font-medium">
                  <div className="flex items-center gap-2 min-w-0">
                    <SpreadsheetIcon className="size-3.5 text-primary shrink-0" />
                    <span className="truncate max-w-[240px] sm:max-w-md">{b.sourceFilename}</span>
                  </div>
                </TableCell>
                <TableCell>{getStatusBadge(b.status)}</TableCell>
                <TableCell className="text-right font-mono text-xs tabular-nums">
                  {enToBnDigits(b.totalRows)}
                </TableCell>
                <TableCell className="text-right font-mono text-xs tabular-nums text-[var(--status-success)] font-semibold">
                  {enToBnDigits(b.committedRows)}
                </TableCell>
                <TableCell className="text-xs text-muted-foreground font-mono tabular-nums">
                  {new Date(b.createdAt).toLocaleString("bn-BD")}
                </TableCell>
                <TableCell className="text-center">
                  <Link
                    href={`/imports/${b.id}`}
                    title={t.imports.viewBatchAction}
                    className={cn(buttonVariants({ variant: "ghost", size: "icon-xs" }), "active:scale-[0.92] transition-transform")}
                  >
                    <EyeIcon className="size-3.5" />
                    <span className="sr-only">{t.imports.viewBatchAction}</span>
                  </Link>
                </TableCell>
              </TableRow>
            ))
          )}
        </TableBody>
      </Table>

      <div className="command-sheet-footer font-mono tabular-nums">
        <span>{`${t.common.total}: ${enToBnDigits(batches.length)}`}</span>
        <span>{`${t.imports.colCommittedRows}: ${enToBnDigits(totalCommitted)}`}</span>
      </div>
    </div>
  );
}
