"use client";

import { useState, useTransition } from "react";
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
            <h1 className="text-2xl font-bold tracking-tight text-foreground">
              পদবি ক্যাটালগ ও ব্যাজ কনফিগারেশন
            </h1>
            <Badge variant="secondary" className="font-mono tabular-nums text-xs">
              মোট পদবি: {designations.length}
            </Badge>
          </div>
          <p className="mt-1 text-sm text-muted-foreground">
            অফিসিয়াল সাংগঠনিক রিপোর্টের ক্রম ও ব্যাজের রঙের তালিকা।
          </p>
        </div>

        {canManageSettings && (
          <Button
            onClick={handleAddAssistantDeputy}
            disabled={isPending}
            className="gap-2"
          >
            <Plus className="h-4 w-4" />
            {isPending ? "তৈরি হচ্ছে..." : "সহকারী উপ-প্রধান পদবি বৃদ্ধি করুন"}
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
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base font-semibold flex items-center gap-2">
            <Award className="h-4 w-4 text-primary" />
            সম্মিলিত রিপোর্টের পদবি অনুক্রম
          </CardTitle>
          <CardDescription>
            রিপোর্টে প্রথম ক্রমানুসারে উপ-প্রধান (সবুজ), পরবর্তীতে সহকারী উপ-প্রধানগণ পজিশন অনুসারে (হলুদ), গ্রুপ লিডারগণ (কমলা) এবং শেষে সকল সহকারী গ্রুপ লিডার ও গ্রুপ সদস্যগণ ব্যাজ নম্বর অনুসারে (লাল) প্রদর্শিত হন।
          </CardDescription>
        </CardHeader>
        <CardContent className="p-0">
          <div className="overflow-x-auto border-t border-border">
            <Table>
              <TableHeader>
                <TableRow className="bg-muted/40 hover:bg-muted/40">
                  <TableHead className="w-20 text-center font-semibold">অগ্রাধিকার</TableHead>
                  <TableHead className="w-24 text-center font-semibold">পজিশন ক্রম</TableHead>
                  <TableHead className="min-w-48 font-semibold">পদবির নাম (বাংলা)</TableHead>
                  <TableHead className="min-w-36 font-semibold">সিস্টেম কোড</TableHead>
                  <TableHead className="w-32 text-center font-semibold">ব্যাজের ধরন</TableHead>
                  <TableHead className="w-24 text-center font-semibold">অ্যাকশন</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {designations.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={6} className="p-4 text-center">
                      <EmptyState
                        title="কোনো পদবি ক্যাটালগ পাওয়া যায়নি"
                        description="সিস্টেমে এখনো কোনো পদবি নথিভুক্ত করা হয়নি।"
                        className="border-0 shadow-none py-8"
                      />
                    </TableCell>
                  </TableRow>
                ) : (
                  designations.map((d) => (
                    <TableRow key={d.id}>
                      <TableCell className="text-center font-mono font-medium">
                        {d.reportPriority}
                      </TableCell>
                      <TableCell className="text-center font-mono">
                        {d.positionOrder !== null ? d.positionOrder : "—"}
                      </TableCell>
                      <TableCell className="font-semibold text-foreground">
                        {d.nameBn}
                      </TableCell>
                      <TableCell className="font-mono text-xs text-muted-foreground">
                        {d.code}
                      </TableCell>
                      <TableCell className="text-center">
                        <Badge
                          variant="outline"
                          className={`text-xs px-2.5 py-0.5 font-medium ${getBadgeColorClass(d.badgeTypeLabel)}`}
                        >
                          {d.badgeTypeLabel}
                        </Badge>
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
                            className="text-muted-foreground hover:text-destructive hover:bg-destructive/10"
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
            <AlertDialogTitle>পদবি মুছে ফেলার নিশ্চিতকরণ</AlertDialogTitle>
            <AlertDialogDescription>
              আপনি কি নিশ্চিত যে অতিরিক্ত পদবি <strong>&ldquo;{deleteTarget?.nameBn}&rdquo;</strong> মুছে ফেলতে চান?
              এই পদবিটি তালিকা থেকে স্থায়ীভাবে অপসারিত হবে।
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="gap-2 sm:gap-2">
            <AlertDialogCancel disabled={isPending}>বাতিল</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              disabled={isPending}
              onClick={() => deleteTarget && handleDeleteAssistantDeputy(deleteTarget)}
            >
              {isPending ? "মুছে ফেলা হচ্ছে..." : "মুছে ফেলুন"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
