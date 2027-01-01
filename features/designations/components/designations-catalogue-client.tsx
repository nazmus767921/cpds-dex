"use client";

import { useState, useTransition } from "react";
import { useI18n } from "@/lib/i18n";
import { enToBnDigits } from "@/domain/reports/badge-type-mapper";

import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { AddIcon, AwardIcon, DeleteIcon } from "@/lib/icons";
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
          setMessage(`"${res.designation.nameBn}" তৈরি করা হয়েছে।`);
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
          setMessage(`"${target.nameBn}" পদবি মুছে ফেলা হয়েছে।`);
          setDeleteTarget(null);
        }
      } catch (err: unknown) {
        setError(err instanceof Error ? err.message : String(err));
        setDeleteTarget(null);
      }
    });
  }

  return (
    <div className="space-y-3">
      {message && (
        <Alert variant="success">
          <AlertDescription>{message}</AlertDescription>
        </Alert>
      )}

      {error && (
        <Alert variant="destructive">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      {/* Unified Command Sheet: Header + Hairline Catalogue Grid + Footer */}
      <div className="command-sheet">
        <div className="command-sheet-header">
          <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-0.5 min-w-0">
            <h1 className="text-base sm:text-[17px] font-semibold text-foreground leading-snug">
              {t.designations.title}
            </h1>
            <Badge variant="secondary" className="font-mono tabular-nums">
              {t.common.total}: {enToBnDigits(designations.length)}
            </Badge>
            <span className="hidden lg:inline text-xs text-muted-foreground">
              · {t.designations.description}
            </span>
          </div>

          {canManageSettings && (
            <Button
              size="sm"
              onClick={handleAddAssistantDeputy}
              disabled={isPending}
              className="gap-1.5"
            >
              <AddIcon className="size-3.5" />
              {isPending ? t.designations.addingState : t.designations.addAsstDeputyBtn}
            </Button>
          )}
        </div>

        <Table>
          <TableHeader>
            <TableRow className="hover:bg-transparent">
              <TableHead className="w-20 text-center">{t.designations.priority}</TableHead>
              <TableHead className="w-24 text-center">{t.designations.positionOrderCol}</TableHead>
              <TableHead className="min-w-48">{t.designations.name}</TableHead>
              <TableHead className="min-w-36">{t.designations.code}</TableHead>
              <TableHead className="w-32 text-center">{t.designations.badgeType}</TableHead>
              <TableHead className="w-20 text-center">{t.common.actions}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {designations.length === 0 ? (
              <TableRow className="hover:bg-transparent border-0">
                <TableCell colSpan={6} className="border-0 p-0 text-center align-middle">
                  <EmptyState
                    title={t.designations.emptyCatalogTitle}
                    description={t.designations.emptyCatalogDesc}
                    className="border-0 rounded-none bg-transparent shadow-none py-10"
                  />
                </TableCell>
              </TableRow>
            ) : (
              designations.map((d) => (
                <TableRow key={d.id}>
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
                      className={`inline-flex items-center px-1.5 py-0.5 rounded-[4px] text-[11px] font-semibold select-none ${getBadgeColorClass(d.badgeTypeLabel)}`}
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
                        <DeleteIcon className="size-3.5" />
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

        <div className="command-sheet-footer">
          <span className="inline-flex items-center gap-1.5">
            <AwardIcon className="size-3.5 text-primary" />
            <span>{t.designations.hierarchyTitle}</span>
          </span>
          <span className="font-mono tabular-nums">
            {t.common.total}: {enToBnDigits(designations.length)}
          </span>
        </div>
      </div>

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
              className="h-9"
            >
              {isPending ? t.designations.deletingState : t.common.delete}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
