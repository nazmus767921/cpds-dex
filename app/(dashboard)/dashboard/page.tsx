import Link from "next/link";
import { redirect } from "next/navigation";
import {
  CheckCircle2,
  AlertTriangle,
  Circle,
  Plus,
  UsersRound,
  FileSpreadsheet,
  FileDown,
  Calendar,
  Building2,
  ChevronRight,
  ExternalLink,
} from "lucide-react";
import { getCurrentActor } from "@/server/auth";
import { hasPermission } from "@/domain/authorization";
import { getCombinedReportData } from "@/features/reports/services/combined-report-service";
import { getAllGroupsReportData } from "@/features/reports/services/group-report-service";
import { groupReadinessIssues } from "@/features/reports/lib/issue-fix-links";
import { enToBnDigits } from "@/domain/reports/badge-type-mapper";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import {
  Card,
  CardHeader,
  CardTitle,
  CardContent,
} from "@/components/ui/card";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const actor = await getCurrentActor();
  if (!actor) {
    redirect("/login");
  }

  // Fetch report data & group readiness using existing services
  const [combinedPayload, allGroupsPayload] = await Promise.all([
    getCombinedReportData(actor),
    getAllGroupsReportData(actor),
  ]);

  const { readiness, metadata } = combinedPayload;
  const { totalGroups, groups } = allGroupsPayload;

  // Group issues with fix links
  const groupIssuesList = groups.map((g) => ({
    groupId: g.groupId,
    groupName: g.groupName,
    issues: g.issues,
  }));
  const groupedIssues = groupReadinessIssues(readiness.issues, groupIssuesList);

  // Evaluate step completion rules from §5.2
  // 1. active people > 0
  const step1Done = readiness.totalActivePersonnel > 0;

  // 2. deputyHead >= 1 and no MISSING_DEPUTY_HEAD
  const step2Done =
    readiness.tierCounts.deputyHead >= 1 &&
    !readiness.issues.some((i) => i.code === "MISSING_DEPUTY_HEAD");

  // 3. active groups > 0
  const step3Done = totalGroups > 0;

  // 4. no warning or error issues
  const step4Done = groupedIssues.length === 0;

  // 5. report ready to export (when 1-4 pass)
  const step5Done = step1Done && step2Done && step3Done && step4Done;

  const stepsCompletedCount = [
    step1Done,
    step2Done,
    step3Done,
    step4Done,
    step5Done,
  ].filter(Boolean).length;
  const progressPercent = Math.round((stepsCompletedCount / 5) * 100);

  // Permission flags
  const canCreatePeople = hasPermission(actor.role, "people:create");
  const canCreateGroup = hasPermission(actor.role, "groups:create");
  const canImport = hasPermission(actor.role, "imports:manage");

  return (
    <div className="space-y-6">
      {/* Event Header Card */}
      <Card className="bg-card border-border">
        <CardContent className="p-5 sm:p-6 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-border/60 pb-4">
            <div>
              <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-foreground">
                স্বাগতম, {actor.name}
              </h1>
              <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground mt-1">
                <span className="font-medium text-foreground">চলতি অনুষ্ঠান:</span>
                <span>{metadata.eventName}</span>
                <span>•</span>
                <span className="flex items-center gap-1 font-mono">
                  <Calendar className="size-3 text-muted-foreground" />
                  {metadata.reportDate}
                </span>
                {metadata.divisionName && (
                  <>
                    <span>•</span>
                    <span className="flex items-center gap-1">
                      <Building2 className="size-3 text-muted-foreground" />
                      {metadata.divisionName}
                    </span>
                  </>
                )}
              </div>
            </div>

            <Button
              variant="outline"
              size="xs"
              nativeButton={false}
              className="self-start sm:self-auto text-xs"
              render={
                <Link href="/reports">
                  <span>রিপোর্ট সেন্টার</span>
                  <ExternalLink className="size-3 ml-1 opacity-70" />
                </Link>
              }
            />
          </div>

          {/* Progress Overview Bar */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs sm:text-sm font-medium">
              <span className="text-foreground font-semibold">রিপোর্ট প্রস্তুতি অগ্রগতি</span>
              <span className="text-muted-foreground">
                <strong className="text-foreground font-mono">
                  {enToBnDigits(stepsCompletedCount)}/৫
                </strong>{" "}
                সম্পন্ন ({enToBnDigits(progressPercent)}%)
              </span>
            </div>
            <Progress value={progressPercent} className="h-2" />
          </div>
        </CardContent>
      </Card>

      {/* 5-Step Actionable Checklist */}
      <Card className="border-border">
        <CardHeader className="pb-3 border-b border-border/60">
          <CardTitle className="text-base font-bold flex items-center justify-between">
            <span>রিপোর্ট প্রস্তুতি চেকলিস্ট</span>
            <Badge
              variant={step5Done ? "default" : "secondary"}
              className={
                step5Done
                  ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-500/20 text-xs"
                  : "text-xs"
              }
            >
              {step5Done ? "সব ঠিক আছে" : `${enToBnDigits(5 - stepsCompletedCount)}টি ধাপ বাকি`}
            </Badge>
          </CardTitle>
        </CardHeader>
        <CardContent className="p-0 divide-y divide-border/60">
          {/* Step 1: People Count */}
          <div className="p-4 sm:p-5 flex items-start justify-between gap-3">
            <div className="flex items-start gap-3">
              {step1Done ? (
                <CheckCircle2 className="size-5 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
              ) : (
                <Circle className="size-5 text-muted-foreground shrink-0 mt-0.5" />
              )}
              <div>
                <div className="font-semibold text-sm sm:text-base text-foreground">
                  {step1Done
                    ? `১. আনসার তালিকা যোগ হয়েছে (${enToBnDigits(readiness.totalActivePersonnel)} জন)`
                    : "১. আনসার তালিকা যোগ করুন"}
                </div>
                <p className="text-xs text-muted-foreground mt-0.5">
                  {step1Done
                    ? "সক্রিয় আনসারদের তথ্য সিস্টেমে সংরক্ষিত আছে।"
                    : "অনুষ্ঠানের জন্য আনসারদের তালিকা যুক্ত করুন।"}
                </p>
              </div>
            </div>

            {!step1Done && canCreatePeople && (
              <Button
                variant="outline"
                size="xs"
                nativeButton={false}
                render={
                  <Link href="/people?action=new">
                    <span>আনসার যোগ করুন</span>
                    <ChevronRight className="size-3 ml-1" />
                  </Link>
                }
              />
            )}
          </div>

          {/* Step 2: Deputy Head & Assistant Deputy Head */}
          <div className="p-4 sm:p-5 flex items-start justify-between gap-3">
            <div className="flex items-start gap-3">
              {step2Done ? (
                <CheckCircle2 className="size-5 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
              ) : (
                <AlertTriangle className="size-5 text-amber-500 shrink-0 mt-0.5" />
              )}
              <div>
                <div className="font-semibold text-sm sm:text-base text-foreground">
                  {step2Done
                    ? "২. উপ-প্রধান ও সহকারী উপ-প্রধান নির্ধারিত"
                    : "২. উপ-প্রধান বা সহকারী উপ-প্রধান নির্ধারণ করুন"}
                </div>
                <p className="text-xs text-muted-foreground mt-0.5">
                  {step2Done
                    ? `উপ-প্রধান (${enToBnDigits(readiness.tierCounts.deputyHead)} জন) ও সহকারী উপ-প্রধান (${enToBnDigits(readiness.tierCounts.assistantDeputyHead)} জন) পদবি নির্ধারিত আছে।`
                    : "সম্মিলিত প্রতিবেদনের শীর্ষ কাঠামোর জন্য উপ-প্রধান পদবি নির্ধারণ আবশ্যক।"}
                </p>
              </div>
            </div>

            {!step2Done && (
              <Button
                variant="outline"
                size="xs"
                nativeButton={false}
                render={
                  <Link href="/people">
                    <span>পদবি দিন</span>
                    <ChevronRight className="size-3 ml-1" />
                  </Link>
                }
              />
            )}
          </div>

          {/* Step 3: Groups */}
          <div className="p-4 sm:p-5 flex items-start justify-between gap-3">
            <div className="flex items-start gap-3">
              {step3Done ? (
                <CheckCircle2 className="size-5 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
              ) : (
                <Circle className="size-5 text-muted-foreground shrink-0 mt-0.5" />
              )}
              <div>
                <div className="font-semibold text-sm sm:text-base text-foreground">
                  {step3Done
                    ? `৩. ${enToBnDigits(totalGroups)}টি গ্রুপ তৈরি হয়েছে`
                    : "৩. গ্রুপ তৈরি করুন"}
                </div>
                <p className="text-xs text-muted-foreground mt-0.5">
                  {step3Done
                    ? `গ্রুপ লিডার ও সহকারী লিডারসহ সক্রিয় গ্রুপের মোট আনসার সংখ্যা ${enToBnDigits(allGroupsPayload.totalMembers)} জন।`
                    : "আনসারদের অন্তর্ভুক্ত করতে নতুন গ্রুপ ও গ্রুপ লিডার নির্ধারণ করুন।"}
                </p>
              </div>
            </div>

            {!step3Done && canCreateGroup && (
              <Button
                variant="outline"
                size="xs"
                nativeButton={false}
                render={
                  <Link href="/groups?action=new">
                    <span>নতুন গ্রুপ</span>
                    <ChevronRight className="size-3 ml-1" />
                  </Link>
                }
              />
            )}
          </div>

          {/* Step 4: Issue Fixes */}
          <div className="p-4 sm:p-5 space-y-3">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-start gap-3">
                {step4Done ? (
                  <CheckCircle2 className="size-5 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                ) : (
                  <AlertTriangle className="size-5 text-amber-500 shrink-0 mt-0.5" />
                )}
                <div>
                  <div className="font-semibold text-sm sm:text-base text-foreground">
                    {step4Done
                      ? "৪. কোনো সমস্যা নেই — সব প্রস্তুত"
                      : `৪. সমস্যা ঠিক করুন (${enToBnDigits(groupedIssues.length)}টি বিষয়)`}
                  </div>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    {step4Done
                      ? "সকল আনসার ও গ্রুপের প্রয়োজনীয় তথ্য নির্ভুলভাবে যাচাই সম্পন্ন।"
                      : "নিচের সমস্যাগুলো ঠিক করলে প্রতিবেদন পুরোপুরি নির্ভুলভাবে প্রস্তুত হবে।"}
                  </p>
                </div>
              </div>
            </div>

            {/* Sub-items for Step 4 with direct fix links */}
            {!step4Done && (
              <div className="ml-8 mt-2 space-y-2">
                {groupedIssues.map((issue) => (
                  <div
                    key={issue.code}
                    className="flex items-center justify-between p-2.5 px-3 rounded-md bg-muted/40 border border-border/50 text-xs"
                  >
                    <div className="flex items-center gap-2 text-foreground">
                      <span className="size-1.5 rounded-full bg-amber-500 shrink-0" />
                      <span>{issue.summaryBn}</span>
                    </div>

                    <Link
                      href={issue.href}
                      className="font-semibold text-primary hover:underline inline-flex items-center gap-1"
                    >
                      <span>{issue.actionTextBn}</span>
                    </Link>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Step 5: Report Download */}
          <div className="p-4 sm:p-5 flex items-start justify-between gap-3">
            <div className="flex items-start gap-3">
              {step5Done ? (
                <CheckCircle2 className="size-5 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
              ) : (
                <Circle className="size-5 text-muted-foreground shrink-0 mt-0.5" />
              )}
              <div>
                <div className="font-semibold text-sm sm:text-base text-foreground">
                  {step5Done
                    ? "৫. রিপোর্ট ডাউনলোড করতে প্রস্তুত"
                    : "৫. রিপোর্ট ডাউনলোড"}
                </div>
                <p className="text-xs text-muted-foreground mt-0.5">
                  সম্মিলিত রিপোর্ট ও সকল গ্রুপের পৃথক তালিকা পিডিএফ বা এক্সেলে ডাউনলোড করুন।
                </p>
              </div>
            </div>

            <Button
              variant={step5Done ? "default" : "outline"}
              size="xs"
              nativeButton={false}
              render={
                <Link href="/reports">
                  <span>{step5Done ? "রিপোর্ট ডাউনলোড" : "রিপোর্ট দেখুন"}</span>
                  <ChevronRight className="size-3 ml-1" />
                </Link>
              }
            />
          </div>
        </CardContent>
      </Card>

      {/* Quick Launch Action Toolbar */}
      <div className="flex flex-wrap items-center gap-2.5 pt-1">
        {canCreatePeople && (
          <Button
            size="sm"
            nativeButton={false}
            render={
              <Link href="/people?action=new">
                <Plus className="size-4 mr-1.5" />
                <span>নতুন আনসার</span>
              </Link>
            }
          />
        )}

        {canCreateGroup && (
          <Button
            size="sm"
            variant="outline"
            nativeButton={false}
            render={
              <Link href="/groups?action=new">
                <UsersRound className="size-4 mr-1.5 text-primary" />
                <span>নতুন গ্রুপ</span>
              </Link>
            }
          />
        )}

        {canImport && (
          <Button
            size="sm"
            variant="outline"
            nativeButton={false}
            render={
              <Link href="/imports/new">
                <FileSpreadsheet className="size-4 mr-1.5 text-primary" />
                <span>ফাইল থেকে আনুন</span>
              </Link>
            }
          />
        )}

        <Button
          size="sm"
          variant="outline"
          nativeButton={false}
          render={
            <Link href="/reports">
              <FileDown className="size-4 mr-1.5 text-primary" />
              <span>রিপোর্ট সেন্টার</span>
            </Link>
          }
        />
      </div>
    </div>
  );
}
