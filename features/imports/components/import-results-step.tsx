"use client";

import Link from "next/link";

import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useI18n } from "@/lib/i18n";
import { enToBnDigits } from "@/domain/reports/badge-type-mapper";
import {
  CheckCircleIcon,
  MembersIcon,
  SpreadsheetIcon,
  AddCircleIcon,
} from "@/lib/icons";

interface ImportResultsStepProps {
  committedRows: number;
  batchId: string;
  onReset: () => void;
}

export function ImportResultsStep({
  committedRows,
  batchId,
  onReset,
}: ImportResultsStepProps) {
  const { t } = useI18n();

  return (
    <div className="space-y-6 max-w-xl mx-auto py-8">
      <Card className="text-center">
        <CardHeader className="pb-4">
          <div className="mx-auto w-12 h-12 rounded-lg border border-[var(--status-success-border)] bg-[var(--status-success-bg)] flex items-center justify-center mb-2">
            <CheckCircleIcon className="w-6 h-6 text-[var(--status-success)]" />
          </div>
          <CardTitle className="text-2xl">{t.imports.resultsSuccessTitle}</CardTitle>
          <CardDescription>
            {t.imports.resultsSuccessDesc}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="p-4 rounded-lg bg-muted/50 border inline-block min-w-[200px]">
            <span className="text-xs text-muted-foreground block font-semibold mb-1">
              {t.imports.totalAddedPersonnel}
            </span>
            <span className="text-4xl font-extrabold text-foreground tabular-nums">
              {enToBnDigits(committedRows)}
            </span>
          </div>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
            <Link
              href="/people"
              className={buttonVariants({ variant: "default", className: "w-full sm:w-auto" })}
            >
              <MembersIcon className="h-4 w-4 mr-2" />
              {t.imports.goToPeopleList}
            </Link>

            <Link
              href={`/imports/${batchId}`}
              className={buttonVariants({ variant: "outline", className: "w-full sm:w-auto" })}
            >
              <SpreadsheetIcon className="h-4 w-4 mr-2" />
              {t.imports.viewBatchDetails}
            </Link>

            <Button
              type="button"
              variant="ghost"
              onClick={onReset}
              className="w-full sm:w-auto"
            >
              <AddCircleIcon className="h-4 w-4 mr-2" />
              {t.imports.newImport}
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
