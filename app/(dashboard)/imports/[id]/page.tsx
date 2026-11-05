import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, CheckCircle2 } from "lucide-react";
import { getCurrentActor } from "@/server/auth";
import { assertAuthenticatedActor } from "@/server/authorization";
import { getImportBatch } from "@/features/imports/services/import-service";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import type { ImportBatchStatus } from "@/server/db/schema";
import type { RowIssue } from "@/domain/imports/row-validator";
import { SetBreadcrumbTitle } from "@/components/layout/breadcrumb-context";

interface PageProps {
  params: Promise<{ id: string }>;
}

export default async function ImportBatchDetailPage({ params }: PageProps) {
  const actor = await getCurrentActor();
  assertAuthenticatedActor(actor);

  const { id } = await params;
  const data = await getImportBatch(id);

  if (!data) {
    notFound();
  }

  const { batch, rows } = data;

  const getStatusBadge = (status: ImportBatchStatus) => {
    switch (status) {
      case "committed":
        return <Badge className="bg-emerald-600 hover:bg-emerald-700">কমিট সম্পন্ন</Badge>;
      case "validated":
        return <Badge className="bg-blue-600 hover:bg-blue-700">যাচাইকৃত</Badge>;
      case "staged":
        return <Badge variant="outline">ড্রাফট / অপেক্ষমাণ</Badge>;
      case "cancelled":
        return <Badge variant="secondary">বাতিলকৃত</Badge>;
      case "failed":
        return <Badge variant="destructive">ব্যর্থ</Badge>;
      default:
        return <Badge variant="outline">{status}</Badge>;
    }
  };

  const getRowStateBadge = (state: string) => {
    switch (state) {
      case "valid":
        return <Badge className="bg-emerald-600 hover:bg-emerald-700">বৈধ</Badge>;
      case "warning":
        return <Badge className="bg-amber-500 hover:bg-amber-600">সতর্কতা</Badge>;
      case "duplicate":
        return <Badge variant="destructive">ডুপ্লিকেট</Badge>;
      case "invalid":
        return <Badge variant="destructive">ত্রুটিপূর্ণ</Badge>;
      default:
        return <Badge variant="outline">{state}</Badge>;
    }
  };

  return (
    <div className="space-y-6">
      <SetBreadcrumbTitle title={batch.sourceFilename || "ইম্পোর্ট বিবরণী"} segment={id} />
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Link
            href="/imports"
            className={buttonVariants({ variant: "outline", size: "sm" })}
          >
            <ArrowLeft className="h-4 w-4 mr-2" />
            হিস্টোরিতে ফিরুন
          </Link>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl font-bold tracking-tight">{batch.sourceFilename}</h1>
              {getStatusBadge(batch.status)}
            </div>
            <p className="text-xs text-muted-foreground mt-0.5">
              আপলোড: {new Date(batch.createdAt).toLocaleString("bn-BD")}
              {batch.committedAt && ` • কমিট: ${new Date(batch.committedAt).toLocaleString("bn-BD")}`}
            </p>
          </div>
        </div>
      </div>

      {/* Metrics */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
        <Card className="p-4">
          <span className="text-xs text-muted-foreground font-medium block">মোট সারি</span>
          <span className="text-2xl font-bold tabular-nums">{batch.totalRows}</span>
        </Card>
        <Card className="p-4 border-emerald-200 dark:border-emerald-900 bg-emerald-50/20">
          <span className="text-xs text-emerald-800 dark:text-emerald-400 font-medium block">বৈধ সারি</span>
          <span className="text-2xl font-bold text-emerald-700 dark:text-emerald-400 tabular-nums">
            {batch.validRows}
          </span>
        </Card>
        <Card className="p-4 border-amber-200 dark:border-amber-900 bg-amber-50/20">
          <span className="text-xs text-amber-800 dark:text-amber-400 font-medium block">সতর্কতা</span>
          <span className="text-2xl font-bold text-amber-700 dark:text-amber-400 tabular-nums">
            {batch.warningRows}
          </span>
        </Card>
        <Card className="p-4 border-red-200 dark:border-red-900 bg-red-50/20">
          <span className="text-xs text-red-800 dark:text-red-400 font-medium block">ত্রুটি / ডুপ্লিকেট</span>
          <span className="text-2xl font-bold text-red-700 dark:text-red-400 tabular-nums">
            {batch.invalidRows + batch.duplicateRows}
          </span>
        </Card>
        <Card className="p-4 bg-muted/40">
          <span className="text-xs text-muted-foreground font-medium block">কমিটকৃত আনসার</span>
          <span className="text-2xl font-bold text-emerald-600 tabular-nums">
            {batch.committedRows}
          </span>
        </Card>
      </div>

      {/* Rows Table */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">ব্যাচের সকল সারির বিবরণ ({rows.length})</CardTitle>
          <CardDescription className="text-xs">
            এই ব্যাচে আপলোডকৃত প্রতিটি সারির ম্যাপিং, মূল্যায়ন ও সংরক্ষণের অবস্থা
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="border rounded-md overflow-x-auto max-h-[500px]">
            <Table>
              <TableHeader className="sticky top-0 bg-background z-10 shadow-xs">
                <TableRow>
                  <TableHead className="w-12 text-center">#</TableHead>
                  <TableHead className="w-24">অবস্থা</TableHead>
                  <TableHead>নাম</TableHead>
                  <TableHead>আনসার আইডি</TableHead>
                  <TableHead>মোবাইল</TableHead>
                  <TableHead>ব্যাজ নং</TableHead>
                  <TableHead>কমিট স্ট্যাটাস</TableHead>
                  <TableHead>মন্তব্য / ত্রুটি</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {rows.map((r) => {
                  const mapped = (r.mappedPayload || {}) as Record<string, string>;
                  const issuesList = Array.isArray(r.issues) ? (r.issues as RowIssue[]) : [];

                  return (
                    <TableRow key={r.id}>
                      <TableCell className="text-center font-mono text-xs tabular-nums text-muted-foreground">
                        {r.rowNumber}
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
                            সংরক্ষিত
                          </Badge>
                        ) : (
                          <span className="text-xs text-muted-foreground">সংরক্ষিত হয়নি</span>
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
                            <CheckCircle2 className="h-3.5 w-3.5 inline" /> সঠিক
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
