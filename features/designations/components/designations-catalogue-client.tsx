"use client";

import { useState, useTransition } from "react";
import { useI18n } from "@/lib/i18n";
import { enToBnDigits } from "@/domain/reports/badge-type-mapper";
import { Plus, Award, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Alert, AlertDescription } from "@/components/ui/alert";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { getBadgeColorClass } from "@/lib/badge-colors";
import {
  createNextAssistantDeputyPositionAction,
  deleteAssistantDeputyPositionAction,
} from "../actions/designation-actions";
import { EmptyState } from "@/components/ui/empty-state";

export interface DesignationItem {
  id: string;
  code: string;
  nameBn: string;
  category: string;
  badgeTypeLabel: "সবুজ" | "হলুদ" | "কমলা" | "লাল";
  reportPriority: number;
  positionOrder: number | null;
  isActive: boolean;
}

interface DesignationsCatalogueClientProps {
  initialDesignations: DesignationItem[];
  canManageSettings: boolean;
}

export function DesignationsCatalogueClient({
  initialDesignations,
  canManageSettings,
}: DesignationsCatalogueClientProps) {
  const { t } = useI18n();
  const [designations, setDesignations] = useState<DesignationItem[]>(initialDesignations);
  const [isPending, startTransition] = useTransition();
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<DesignationItem | null>(null);

  function handleAddAssistantDeputy() {
    setMessage(null);
    setError(null);
    startTransition(async () => {
      try {
        const res = await createNextAssistantDeputyPositionAction();
        if (res.success && res.designation) {
          setDesignations((prev) => [...prev, res.designation as DesignationItem].sort((a, b) => {
            if (a.reportPriority !== b.reportPriority) return a.reportPriority - b.reportPriority;
            return (a.positionOrder ?? 0) - (b.positionOrder ?? 0);
          }));
          setMessage(`সফলভাবে "${res.designation.nameBn}" তৈরি করা হয়েছে।`);
        }
      } catch (err: unknown) {
        setError(err instanceof Error ? err.message : String(err));
      }
    });
  }

  function handleDeleteAssistantDeputy(target: DesignationItem) {
    setMessage(null);
    setError(null);
    startTransition(async () => {
      try {
        const res = await deleteAssistantDeputyPositionAction(target.id);
        if (res.success) {
          setDesignations((prev) => prev.filter((d) => d.id !== target.id));
          setMessage(`সফলভাবে "${target.nameBn}" পদবি মুছে ফেলা হয়েছে।`);
          setDeleteTarget(null);
        }
      } catch (err: unknown) {
        setError(err instanceof Error ? err.message : String(err));
        setDeleteTarget(null);
      }
    });
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-3">
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-foreground text-balance">
              {t.designations.title}
            </h1>
            <Badge variant="secondary" className="font-mono tabular-nums text-xs">
              {t.common.total}: {enToBnDigits(designations.length)}
            </Badge>
          </div>
          <p className="mt-1 text-xs sm:text-sm text-muted-foreground text-pretty">
            {t.designations.description}
          </p>
        </div>

        {canManageSettings && (
          <Button
            onClick={handleAddAssistantDeputy}
            disabled={isPending}
            className="gap-2 active:scale-[0.96] transition-transform"
          >
            <Plus className="h-4 w-4" />
            {isPending ? t.designations.addingState : t.designations.addAsstDeputyBtn}
          </Button>
        )}
      </div>

      {message && (
        <Alert className="border-emerald-500/50 bg-emerald-50 dark:bg-emerald-950/30 text-emerald-900 dark:text-emerald-200">
          <AlertDescription>{message}</AlertDescription>
        </Alert>
      )}

      {error && (
        <Alert variant="destructive">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      {/* Info Card on Hierarchy */}
      <Card className="shadow-none border border-border">
        <CardHeader className="pb-3">
          <CardTitle className="text-base font-semibold flex items-center gap-2">
            <Award className="h-4 w-4 text-primary" />
            {t.designations.hierarchyTitle}
          </CardTitle>
          <CardDescription>
            {t.designations.hierarchyDesc}
          </CardDescription>
        </CardHeader>
        <CardContent className="p-0">
          <div className="overflow-x-auto border-t border-border">
            <Table>
              <TableHeader>
                <TableRow className="bg-muted/40 hover:bg-muted/40 h-11">
                  <TableHead className="w-20 text-center font-semibold">{t.designations.priority}</TableHead>
                  <TableHead className="w-24 text-center font-semibold">{t.designations.positionOrderCol}</TableHead>
                  <TableHead className="min-w-48 font-semibold">{t.designations.name}</TableHead>
                  <TableHead className="min-w-36 font-semibold">{t.designations.code}</TableHead>
                  <TableHead className="w-32 text-center font-semibold">{t.designations.badgeType}</TableHead>
                  <TableHead className="w-24 text-center font-semibold">{t.common.actions}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {designations.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={6} className="p-4 text-center">
                      <EmptyState
                        title={t.designations.emptyCatalogTitle}
                        description={t.designations.emptyCatalogDesc}
                        className="border-0 shadow-none py-8"
                      />
                    </TableCell>
                  </TableRow>
                ) : (
                  designations.map((d) => (
                    <TableRow key={d.id} className="h-12 hover:bg-muted/30">
                      <TableCell className="text-center font-mono font-medium tabular-nums">
                        {enToBnDigits(d.reportPriority)}
                      </TableCell>
                      <TableCell className="text-center font-mono tabular-nums">
                        {d.positionOrder !== null ? enToBnDigits(d.positionOrder) : "—"}
                      </TableCell>
                      <TableCell className="font-semibold text-foreground">
                        {d.nameBn}
                      </TableCell>
                      <TableCell className="font-mono text-xs text-muted-foreground">
                        {d.code}
                      </TableCell>
                      <TableCell className="text-center">
                        <span
                          className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-semibold select-none ${getBadgeColorClass(d.badgeTypeLabel)}`}
                        >
                          {d.badgeTypeLabel}
                        </span>
                      </TableCell>
                      <TableCell className="text-center">
                        {canManageSettings &&
                        d.category === "assistant_deputy_head" &&
                        (d.positionOrder ?? 0) > 2 ? (
                          <Button
                            variant="ghost"
                            size="icon-xs"
                            onClick={() => setDeleteTarget(d)}
                            disabled={isPending}
                            aria-label={`"${d.nameBn}" পদবি মুছে ফেলুন`}
                            className="text-muted-foreground hover:text-destructive hover:bg-destructive/10 active:scale-[0.92] transition-transform"
                          >
                            <Trash2 className="size-3.5" />
                          </Button>
                        ) : (
                          <span className="text-muted-foreground/40">—</span>
                        )}
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>

      {/* Delete Confirmation Alert Dialog */}
      <AlertDialog
        open={deleteTarget !== null}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t.designations.deleteModalTitle}</AlertDialogTitle>
            <AlertDialogDescription>
              {t.designations.deleteModalDesc.replace("{name}", deleteTarget?.nameBn || "")}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="gap-2 sm:gap-2">
            <AlertDialogCancel disabled={isPending}>{t.common.cancel}</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              disabled={isPending}
              onClick={() => deleteTarget && handleDeleteAssistantDeputy(deleteTarget)}
              className="active:scale-[0.96] transition-transform"
            >
              {isPending ? t.designations.deletingState : t.common.delete}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
