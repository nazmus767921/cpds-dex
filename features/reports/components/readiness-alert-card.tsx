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
              প্রতিবেদনে অন্তর্ভুক্ত
            </CardTitle>
            <UserCheck className="h-4 w-4 text-primary" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold font-mono tabular-nums">
              {totalIncludedRows} <span className="text-sm font-normal text-muted-foreground">জন</span>
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              মোট সক্রিয় কর্মী: <span className="font-mono tabular-nums">{totalActivePersonnel}</span>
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
                <span className="font-mono tabular-nums font-semibold">{tierCounts.deputyHead}</span>
              </div>
              <div className="flex justify-between items-center">
                <span>সহকারী উপ-প্রধান (হলুদ):</span>
                <span className="font-mono tabular-nums font-semibold">{tierCounts.assistantDeputyHead}</span>
              </div>
              <div className="flex justify-between items-center">
                <span>গ্রুপ লিডার (কমলা):</span>
                <span className="font-mono tabular-nums font-semibold">{tierCounts.groupLeader}</span>
              </div>
              <div className="flex justify-between items-center">
                <span>গ্রুপ সদস্য (লাল):</span>
                <span className="font-mono tabular-nums font-semibold">{tierCounts.groupMember}</span>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="border-border">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              অন্তর্ভুক্তহীন কর্মী (বাদ)
            </CardTitle>
            <UserX className="h-4 w-4 text-amber-600 dark:text-amber-400" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold font-mono tabular-nums text-amber-600 dark:text-amber-400">
              {totalUnassignedPersonnel} <span className="text-sm font-normal text-muted-foreground">জন</span>
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              গ্রুপ বা শীর্ষ পদে নিযুক্ত না থাকায় বাদ
            </p>
          </CardContent>
        </Card>

        <Card className="border-border">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              প্রস্তুতি ও স্বাস্থ্য
            </CardTitle>
            {errorIssues.length > 0 ? (
              <ShieldAlert className="h-4 w-4 text-destructive" />
            ) : warningIssues.length > 0 ? (
              <AlertTriangle className="h-4 w-4 text-amber-500" />
            ) : (
              <CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
            )}
          </CardHeader>
          <CardContent>
            <div className="mt-1">
              {errorIssues.length > 0 ? (
                <Badge variant="destructive" className="font-medium">
                  {errorIssues.length}টি ত্রুটি রয়েছে
                </Badge>
              ) : warningIssues.length > 0 ? (
                <Badge variant="outline" className="text-amber-700 bg-amber-500/10 border-amber-500/20 font-medium">
                  {warningIssues.length}টি সতর্কতা রয়েছে
                </Badge>
              ) : (
                <Badge variant="outline" className="text-emerald-700 bg-emerald-500/10 border-emerald-500/20 font-medium">
                  প্রতিবেদন প্রস্তুত
                </Badge>
              )}
            </div>
            <p className="text-xs text-muted-foreground mt-2">
              ৪-স্তরীয় বিন্যাস ইঞ্জিন সক্রিয়
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Warnings & Issues List */}
      {warningIssues.length > 0 && (
        <Alert className="border-amber-500/20 bg-amber-500/5 text-amber-900 dark:text-amber-200">
          <AlertTriangle className="h-4 w-4 text-amber-600 dark:text-amber-400" />
          <AlertTitle className="font-semibold text-sm">
            প্রতিবেদন প্রস্তুতি ও ডাটা সতর্কতা ({warningIssues.length}টি)
          </AlertTitle>
          <AlertDescription className="mt-2 text-xs space-y-1">
            <p className="text-muted-foreground mb-2">
              এই সতর্কতাগুলো প্রতিবেদন প্রিভিউ দেখতে বা রপ্তানি করতে বাধা দেবে না, তবে সরকারি নথির নির্ভুলতার জন্য যাচাই করুন:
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
          <Info className="h-4 w-4 text-muted-foreground shrink-0" />
          <span>
            <strong>অনুরোধ নীতি অনুযায়ী:</strong> গ্রুপ বা শীর্ষ পদবি বহির্ভূত কর্মীরা সম্মিলিত প্রতিবেদনে অন্তর্ভুক্ত হননি। তাদের অন্তর্ভুক্ত করতে গ্রুপ ব্যবস্থাপনায় গিয়ে গ্রুপে যুক্ত করুন।
          </span>
        </div>
      )}
    </div>
  );
}
