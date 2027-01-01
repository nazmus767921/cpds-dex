import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

import type { GroupReportPayload } from "@/domain/reports/types";
import { enToBnDigits } from "@/domain/reports/badge-type-mapper";
import {
  ErrorCircleIcon,
  WarningIcon,
  CheckCircleIcon,
  ShieldCheckIcon,
  UserCheckIcon,
  MembersIcon,
} from "@/lib/icons";

interface GroupReadinessCardProps {
  payload: GroupReportPayload;
}

export function GroupReadinessCard({ payload }: GroupReadinessCardProps) {
  const hasErrors = payload.issues.some((i) => i.severity === "error");
  const hasWarnings = payload.issues.some((i) => i.severity === "warning");

  return (
    <div className="space-y-4">
      {/* Metrics & Overview Card */}
      <Card>
        <CardHeader className="pb-3 border-b">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <CardTitle className="text-lg font-bold flex items-center gap-2">
              <ShieldCheckIcon className="h-5 w-5 text-primary" />
              <span>রিপোর্ট ওভারভিউ ও লিডার তথ্য</span>
            </CardTitle>
            <div className="flex items-center gap-2">
              <span className="text-xs text-muted-foreground">ফাইলের নাম:</span>
              <Badge variant="outline" className="font-mono bg-muted font-bold text-xs">
                {payload.exportSlug}
              </Badge>
            </div>
          </div>
        </CardHeader>
        <CardContent className="pt-4 grid grid-cols-1 sm:grid-cols-3 gap-4">
          {/* Leader Card */}
          <div className="p-3 rounded-lg border bg-muted/20 space-y-1">
            <div className="text-xs text-muted-foreground flex items-center gap-1 font-medium">
              <UserCheckIcon className="h-3.5 w-3.5 text-orange-600" />
              <span>গ্রুপ লিডার</span>
            </div>
            <div className="font-bold text-foreground">
              {payload.leader?.name || <span className="text-destructive">লিডার অনুপস্থিত</span>}
            </div>
            <div className="text-xs text-muted-foreground font-mono">
              ব্যাজ নং: {payload.leader?.badgeNo || "নেই"}
            </div>
            <div className="text-xs text-muted-foreground pt-1">
              *মুদ্রিত প্রতিবেদনে লিডার অন্তর্ভুক্ত থাকবেন না
            </div>
          </div>

          {/* Assistant Leader Card */}
          <div className="p-3 rounded-lg border bg-muted/20 space-y-1">
            <div className="text-xs text-muted-foreground flex items-center gap-1 font-medium">
              <MembersIcon className="h-3.5 w-3.5 text-[var(--status-warning)]" />
              <span>সহকারী গ্রুপ লিডার (তালিকার ১ম সারি)</span>
            </div>
            <div className="font-bold text-foreground">
              {payload.assistantLeader ? (
                payload.assistantLeader.name
              ) : (
                <span className="text-[var(--status-warning)]">নির্ধারিত নেই</span>
              )}
            </div>
            <div className="text-xs text-muted-foreground font-mono">
              ব্যাজ নং: {payload.assistantLeader?.badgeNo || "—"}
            </div>
          </div>

          {/* Members Metric */}
          <div className="p-3 rounded-lg border bg-muted/20 space-y-1">
            <div className="text-xs text-muted-foreground font-medium">
              সদস্য সংখ্যা
            </div>
            <div className="text-2xl font-bold font-mono text-foreground">
              {enToBnDigits(payload.totalMembers)} <span className="text-xs font-normal text-muted-foreground">জন</span>
            </div>
            <div className="text-xs flex items-center gap-1">
              {!hasErrors && !hasWarnings ? (
                <span className="text-[var(--status-success)] flex items-center gap-1">
                  <CheckCircleIcon className="h-3.5 w-3.5" /> রিপোর্ট প্রস্তুত
                </span>
              ) : (
                <span className="text-[var(--status-warning)] flex items-center gap-1">
                  <WarningIcon className="h-3.5 w-3.5" /> ঠিক করা দরকার
                </span>
              )}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Warning & Error Alerts */}
      {payload.issues.map((issue, idx) => {
        const isError = issue.severity === "error";
        return (
          <Alert
            key={idx}
            variant={isError ? "destructive" : "default"}
            className={!isError ? "border-[var(--status-warning-border)] bg-[var(--status-warning-bg)] text-[var(--status-warning)]" : undefined}
          >
            {isError ? (
              <ErrorCircleIcon className="h-4 w-4" />
            ) : (
              <WarningIcon className="h-4 w-4 text-[var(--status-warning)]" />
            )}
            <AlertTitle className="font-bold text-sm">
              {isError ? "রিপোর্ট ব্লকিং সমস্যা" : "সতর্কতা নোটিশ"}
            </AlertTitle>
            <AlertDescription className="text-xs mt-0.5">
              {issue.messageBn}
            </AlertDescription>
          </Alert>
        );
      })}
    </div>
  );
}
