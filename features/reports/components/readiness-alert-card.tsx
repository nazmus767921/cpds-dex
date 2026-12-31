"use client";

import {
  AlertTriangle,
  CheckCircle2,
  Info,
  ShieldAlert,
  Users,
  UserCheck,
  UserX,
} from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { CombinedReportReadiness } from "@/domain/reports/types";
import { enToBnDigits } from "@/domain/reports/badge-type-mapper";

interface ReadinessAlertCardProps {
  readiness: CombinedReportReadiness;
}

export function ReadinessAlertCard({ readiness }: ReadinessAlertCardProps) {
  const { totalActivePersonnel, totalIncludedRows, totalUnassignedPersonnel, tierCounts, issues } =
    readiness;

  const warningIssues = issues.filter((i) => i.severity === "warning");
  const errorIssues = issues.filter((i) => i.severity === "error");

  return (
    <div className="space-y-4">
      {/* Metrics Summary Grid */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card className="border-border">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              রিপোর্টে অন্তর্ভুক্ত
            </CardTitle>
            <UserCheck className="h-4 w-4 text-primary" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold font-mono tabular-nums">
              {enToBnDigits(totalIncludedRows)} <span className="text-sm font-normal text-muted-foreground">জন</span>
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              মোট সক্রিয় আনসার: <span className="font-mono tabular-nums">{enToBnDigits(totalActivePersonnel)}</span>
            </p>
          </CardContent>
        </Card>

        <Card className="border-border">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              পদবি কাঠামো বিন্যাস
            </CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-xs space-y-1 mt-1">
              <div className="flex justify-between items-center">
                <span>উপ-প্রধান (সবুজ):</span>
                <span className="font-mono tabular-nums font-semibold">{enToBnDigits(tierCounts.deputyHead)}</span>
              </div>
              <div className="flex justify-between items-center">
                <span>সহকারী উপ-প্রধান (হলুদ):</span>
                <span className="font-mono tabular-nums font-semibold">{enToBnDigits(tierCounts.assistantDeputyHead)}</span>
              </div>
              <div className="flex justify-between items-center">
                <span>গ্রুপ লিডার (কমলা):</span>
                <span className="font-mono tabular-nums font-semibold">{enToBnDigits(tierCounts.groupLeader)}</span>
              </div>
              <div className="flex justify-between items-center">
                <span>আনসার (লাল):</span>
                <span className="font-mono tabular-nums font-semibold">{enToBnDigits(tierCounts.groupMember)}</span>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="border-border">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              গ্রুপে নেই
            </CardTitle>
            <UserX className="h-4 w-4 text-[var(--status-warning)]" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold font-mono tabular-nums text-[var(--status-warning)]">
              {enToBnDigits(totalUnassignedPersonnel)} <span className="text-sm font-normal text-muted-foreground">জন</span>
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              গ্রুপ বা কোনো পদে নিযুক্ত না থাকায় রিপোর্টে আসেনি
            </p>
          </CardContent>
        </Card>

        <Card className="border-border">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              প্রস্তুতি
            </CardTitle>
            {errorIssues.length > 0 ? (
              <ShieldAlert className="h-4 w-4 text-destructive" />
            ) : warningIssues.length > 0 ? (
              <AlertTriangle className="h-4 w-4 text-[var(--status-warning)]" />
            ) : (
              <CheckCircle2 className="h-4 w-4 text-[var(--status-success)]" />
            )}
          </CardHeader>
          <CardContent>
            <div className="mt-1">
              {errorIssues.length > 0 ? (
                <Badge variant="destructive" className="font-medium">
                  {enToBnDigits(errorIssues.length)}টি ত্রুটি রয়েছে
                </Badge>
              ) : warningIssues.length > 0 ? (
                <Badge variant="outline" className="text-[var(--status-warning)] bg-[var(--status-warning-bg)] border-[var(--status-warning-border)] font-medium">
                  {enToBnDigits(warningIssues.length)}টি সতর্কতা রয়েছে
                </Badge>
              ) : (
                <Badge variant="outline" className="text-[var(--status-success)] bg-[var(--status-success-bg)] border-[var(--status-success-border)] font-medium">
                  রিপোর্ট প্রস্তুত
                </Badge>
              )}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Warnings & Issues List */}
      {warningIssues.length > 0 && (
        <Alert className="border-[var(--status-warning-border)] bg-[var(--status-warning-bg)] text-[var(--status-warning)]">
          <AlertTriangle className="h-4 w-4 text-[var(--status-warning)]" />
          <AlertTitle className="font-semibold text-sm">
            রিপোর্ট প্রস্তুতি ও ডাটা সতর্কতা ({enToBnDigits(warningIssues.length)}টি)
          </AlertTitle>
          <AlertDescription className="mt-2 text-xs space-y-1">
            <p className="text-muted-foreground mb-2">
              এই সতর্কতাগুলো রিপোর্ট দেখতে বা ডাউনলোড করতে বাধা দেবে না, তবে নির্ভুলতার জন্য যাচাই করে নেওয়া ভালো:
            </p>
            <ul className="list-disc list-inside space-y-1 max-h-32 overflow-y-auto">
              {warningIssues.map((issue, idx) => (
                <li key={`${issue.code}-${idx}`} className="text-foreground">
                  {issue.messageBn}
                </li>
              ))}
            </ul>
          </AlertDescription>
        </Alert>
      )}

      {/* Unassigned Personnel Notice */}
      {totalUnassignedPersonnel > 0 && (
        <div className="rounded-md border border-border bg-muted/30 p-3 text-xs text-muted-foreground flex items-center gap-2">
          <Info className="h-4 w-4 text-primary shrink-0" />
          <span>
            <strong>নিয়ম নীতি:</strong> যারা কোনো গ্রুপ বা পদে অন্তর্ভুক্ত নন, সরকারি বিন্যাস নিয়ম অনুযায়ী তারা এই সম্মিলিত রিপোর্টে আসবেন না।
          </span>
        </div>
      )}
    </div>
  );
}
