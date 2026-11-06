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
  ChevronRight,
  ExternalLink,
} from "lucide-react";
import { getCurrentActor } from "@/server/auth";
import { hasPermission } from "@/domain/authorization";
import { getCombinedReportData } from "@/features/reports/services/combined-report-service";
import { getAllGroupsReportData } from "@/features/reports/services/group-report-service";
import { getCurrentReportEvent } from "@/features/reports/services/report-event-service";
import { formatIsoToBnDate } from "@/features/reports/schemas/report-export-schema";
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
import { getServerTranslation } from "@/lib/i18n/server";
import { FormatDownloadDropdown } from "@/features/dashboard/components/format-download-dropdown";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const actor = await getCurrentActor();
  if (!actor) {
    redirect("/login");
  }

  const { locale } = await getServerTranslation();
  const isEn = locale === "en";

  // Fetch report data & group readiness using existing services
  const [combinedPayload, allGroupsPayload, reportEvent] = await Promise.all([
    getCombinedReportData(actor),
    getAllGroupsReportData(actor),
    getCurrentReportEvent(actor),
  ]);

  const { readiness } = combinedPayload;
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
  const canExportReport = hasPermission(actor.role, "reports:export");

  return (
    <div className="space-y-6">
      {/* Event Header & Command Card */}
      <Card className="bg-card border-border shadow-none">
        <CardContent className="p-5 sm:p-6 space-y-5">
          {/* Top Row: Event Identification + First-Screen Quick Actions */}
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 border-b border-border/60 pb-5">
            <div className="space-y-1">
              <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-foreground text-balance">
                {reportEvent.eventName}
              </h1>
              <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                <span className="font-medium text-foreground">
                  {isEn ? "Division:" : "বিভাগ:"}
                </span>
                <span>{reportEvent.divisionName}</span>
                <span className="text-muted-foreground/60">•</span>
                <span className="inline-flex items-center gap-1 font-mono tabular-nums">
                  <Calendar className="size-3.5 text-muted-foreground" aria-hidden="true" />
                  {formatIsoToBnDate(reportEvent.reportDate)}
                </span>
              </div>
            </div>

            {/* 1-Click Action Toolbar on First Screen */}
            <div className="flex flex-wrap items-center gap-2">
              {canCreatePeople && (
                <Button
                  size="sm"
                  nativeButton={false}
                  render={
                    <Link href="/people?action=new">
                      <Plus className="size-3.5 mr-1" aria-hidden="true" />
                      <span>{isEn ? "New Personnel" : "নতুন আনসার"}</span>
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
                      <UsersRound className="size-3.5 mr-1 text-primary" aria-hidden="true" />
                      <span>{isEn ? "New Group" : "নতুন গ্রুপ"}</span>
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
                      <FileSpreadsheet className="size-3.5 mr-1 text-primary" aria-hidden="true" />
                      <span>{isEn ? "Import" : "ইম্পোর্ট"}</span>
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
                    <FileDown className="size-3.5 mr-1 text-primary" aria-hidden="true" />
                    <span>{isEn ? "Report Centre" : "রিপোর্ট সেন্টার"}</span>
                  </Link>
                }
              />

              {canExportReport && (
                <FormatDownloadDropdown
                  eventName={reportEvent.eventName}
                  divisionName={reportEvent.divisionName}
                  reportDate={reportEvent.reportDate}
                />
              )}
            </div>
          </div>

          {/* High-Density Typography-First Metrics Ledger */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 pt-1">
            <div className="space-y-1">
              <div className="text-xs font-medium text-muted-foreground">
                {isEn ? "Active Personnel" : "সক্রিয় আনসার"}
              </div>
              <div className="text-xl sm:text-2xl font-bold font-mono tabular-nums text-foreground">
                {enToBnDigits(readiness.totalActivePersonnel)}
                <span className="text-xs font-normal text-muted-foreground ml-1 font-sans">
                  {isEn ? "persons" : "জন"}
                </span>
              </div>
            </div>

            <div className="space-y-1">
              <div className="text-xs font-medium text-muted-foreground">
                {isEn ? "Formed Groups" : "গঠিত গ্রুপ"}
              </div>
              <div className="text-xl sm:text-2xl font-bold font-mono tabular-nums text-foreground">
                {enToBnDigits(totalGroups)}
                <span className="text-xs font-normal text-muted-foreground ml-1 font-sans">
                  {isEn ? "groups" : "টি"}
                </span>
              </div>
            </div>

            <div className="space-y-1">
              <div className="text-xs font-medium text-muted-foreground">
                {isEn ? "Leadership Structure" : "শীর্ষ নেতৃত্ব কাঠামো"}
              </div>
              <div className="text-sm sm:text-base font-semibold text-foreground flex items-center gap-1.5 mt-0.5">
                {step2Done ? (
                  <>
                    <CheckCircle2 className="size-4 text-emerald-600 dark:text-emerald-400 shrink-0" aria-hidden="true" />
                    <span className="text-emerald-700 dark:text-emerald-300 font-medium">
                      {isEn ? "Assigned" : "উপ-প্রধান নির্ধারিত"}
                    </span>
                  </>
                ) : (
                  <>
                    <AlertTriangle className="size-4 text-amber-500 shrink-0" aria-hidden="true" />
                    <span className="text-amber-700 dark:text-amber-300 font-medium">
                      {isEn ? "Missing" : "উপ-প্রধান বাকি"}
                    </span>
                  </>
                )}
              </div>
            </div>

            <div className="space-y-1">
              <div className="text-xs font-medium text-muted-foreground">
                {isEn ? "Pending Issues" : "অমীমাংসিত বিষয়"}
              </div>
              <div className="text-xl sm:text-2xl font-bold font-mono tabular-nums text-foreground">
                {step4Done ? (
                  <span className="text-emerald-600 dark:text-emerald-400 text-sm sm:text-base font-semibold font-sans">
                    {isEn ? "0 (All Clear)" : "০ (সব প্রস্তুত)"}
                  </span>
                ) : (
                  <span className="text-amber-600 dark:text-amber-400">
                    {enToBnDigits(groupedIssues.length)}
                    <span className="text-xs font-normal text-muted-foreground ml-1 font-sans">
                      {isEn ? "items" : "টি"}
                    </span>
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* Progress Overview Bar */}
          <div className="space-y-2 pt-2 border-t border-border/50">
            <div className="flex items-center justify-between text-xs sm:text-sm font-medium">
              <span className="text-foreground font-semibold">
                {isEn ? "Report Readiness Progress" : "রিপোর্ট প্রস্তুতি অগ্রগতি"}
              </span>
              <span className="text-muted-foreground">
                <strong className="text-foreground font-mono tabular-nums">
                  {enToBnDigits(stepsCompletedCount)}/৫
                </strong>{" "}
                {isEn ? "Completed" : "সম্পন্ন"} (<span className="font-mono tabular-nums">{enToBnDigits(progressPercent)}%</span>)
              </span>
            </div>
            <Progress value={progressPercent} className="h-2" />
          </div>
        </CardContent>
      </Card>

      {/* 5-Step Actionable Checklist Card */}
      <Card className="border-border shadow-none">
        <CardHeader className="p-5 pb-3 border-b border-border/60">
          <CardTitle className="text-base font-bold flex items-center justify-between text-balance">
            <span>{isEn ? "Report Readiness Checklist" : "রিপোর্ট প্রস্তুতি চেকলিস্ট"}</span>
            <Badge
              variant={step5Done ? "default" : "secondary"}
              className={
                step5Done
                  ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-500/20 text-xs font-medium"
                  : "text-xs font-medium"
              }
            >
              {step5Done
                ? isEn
                  ? "All Clear"
                  : "সব ঠিক আছে"
                : isEn
                ? `${enToBnDigits(5 - stepsCompletedCount)} steps left`
                : `${enToBnDigits(5 - stepsCompletedCount)}টি ধাপ বাকি`}
            </Badge>
          </CardTitle>
        </CardHeader>
        <CardContent className="p-0 divide-y divide-border/60">
          {/* Step 1: People Count */}
          <div className="p-4 sm:p-5 flex items-start justify-between gap-3">
            <div className="flex items-start gap-3">
              {step1Done ? (
                <CheckCircle2 className="size-5 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" aria-hidden="true" />
              ) : (
                <Circle className="size-5 text-muted-foreground shrink-0 mt-0.5" aria-hidden="true" />
              )}
              <div className="space-y-0.5">
                <div className="font-semibold text-sm sm:text-base text-foreground text-balance">
                  {step1Done
                    ? isEn
                      ? `1. Personnel Roster Added (${enToBnDigits(readiness.totalActivePersonnel)} persons)`
                      : `১. আনসার তালিকা যোগ হয়েছে (${enToBnDigits(readiness.totalActivePersonnel)} জন)`
                    : isEn
                    ? "1. Add Personnel Roster"
                    : "১. আনসার তালিকা যোগ করুন"}
                </div>
                <p className="text-xs text-muted-foreground text-pretty leading-relaxed">
                  {step1Done
                    ? isEn
                      ? "Active personnel records are stored in the system."
                      : "সক্রিয় আনসারদের তথ্য সিস্টেমে সংরক্ষিত আছে।"
                    : isEn
                    ? "Add personnel roster for the event."
                    : "অনুষ্ঠানের জন্য আনসারদের তালিকা যুক্ত করুন।"}
                </p>
              </div>
            </div>

            {!step1Done && canCreatePeople && (
              <Button
                variant="outline"
                size="sm"
                nativeButton={false}
                render={
                  <Link href="/people?action=new">
                    <span>{isEn ? "Add Personnel" : "আনসার যোগ করুন"}</span>
                    <ChevronRight className="size-3.5 ml-1" aria-hidden="true" />
                  </Link>
                }
              />
            )}
          </div>

          {/* Step 2: Deputy Head & Assistant Deputy Head */}
          <div className="p-4 sm:p-5 flex items-start justify-between gap-3">
            <div className="flex items-start gap-3">
              {step2Done ? (
                <CheckCircle2 className="size-5 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" aria-hidden="true" />
              ) : (
                <AlertTriangle className="size-5 text-amber-500 shrink-0 mt-0.5" aria-hidden="true" />
              )}
              <div className="space-y-0.5">
                <div className="font-semibold text-sm sm:text-base text-foreground text-balance">
                  {step2Done
                    ? isEn
                      ? "2. Deputy Chief & Assistant Assigned"
                      : "২. উপ-প্রধান ও সহকারী উপ-প্রধান নির্ধারিত"
                    : isEn
                    ? "2. Assign Deputy Head & Assistant"
                    : "২. উপ-প্রধান বা সহকারী উপ-প্রধান নির্ধারণ করুন"}
                </div>
                <p className="text-xs text-muted-foreground text-pretty leading-relaxed">
                  {step2Done
                    ? isEn
                      ? `Deputy Chief (${enToBnDigits(readiness.tierCounts.deputyHead)}) & Assistant (${enToBnDigits(readiness.tierCounts.assistantDeputyHead)}) designations assigned.`
                      : `উপ-প্রধান (${enToBnDigits(readiness.tierCounts.deputyHead)} জন) ও সহকারী উপ-প্রধান (${enToBnDigits(readiness.tierCounts.assistantDeputyHead)} জন) পদবি নির্ধারিত আছে।`
                    : isEn
                    ? "Deputy Head designation is required for top organizational hierarchy."
                    : "সম্মিলিত প্রতিবেদনের শীর্ষ কাঠামোর জন্য উপ-প্রধান পদবি নির্ধারণ আবশ্যক।"}
                </p>
              </div>
            </div>

            {!step2Done && (
              <Button
                variant="outline"
                size="sm"
                nativeButton={false}
                render={
                  <Link href="/people">
                    <span>{isEn ? "Assign Designation" : "পদবি দিন"}</span>
                    <ChevronRight className="size-3.5 ml-1" aria-hidden="true" />
                  </Link>
                }
              />
            )}
          </div>

          {/* Step 3: Groups */}
          <div className="p-4 sm:p-5 flex items-start justify-between gap-3">
            <div className="flex items-start gap-3">
              {step3Done ? (
                <CheckCircle2 className="size-5 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" aria-hidden="true" />
              ) : (
                <Circle className="size-5 text-muted-foreground shrink-0 mt-0.5" aria-hidden="true" />
              )}
              <div className="space-y-0.5">
                <div className="font-semibold text-sm sm:text-base text-foreground text-balance">
                  {step3Done
                    ? isEn
                      ? `3. ${enToBnDigits(totalGroups)} Groups Formed`
                      : `৩. ${enToBnDigits(totalGroups)}টি গ্রুপ তৈরি হয়েছে`
                    : isEn
                    ? "3. Form Groups"
                    : "৩. গ্রুপ তৈরি করুন"}
                </div>
                <p className="text-xs text-muted-foreground text-pretty leading-relaxed">
                  {step3Done
                    ? isEn
                      ? `Active groups formed with ${enToBnDigits(allGroupsPayload.totalMembers)} members total.`
                      : `গ্রুপ লিডার ও সহকারী লিডারসহ সক্রিয় গ্রুপের মোট আনসার সংখ্যা ${enToBnDigits(allGroupsPayload.totalMembers)} জন।`
                    : isEn
                    ? "Create groups and assign group leaders to organize personnel."
                    : "আনসারদের অন্তর্ভুক্ত করতে নতুন গ্রুপ ও গ্রুপ লিডার নির্ধারণ করুন।"}
                </p>
              </div>
            </div>

            {!step3Done && canCreateGroup && (
              <Button
                variant="outline"
                size="sm"
                nativeButton={false}
                render={
                  <Link href="/groups?action=new">
                    <span>{isEn ? "New Group" : "নতুন গ্রুপ"}</span>
                    <ChevronRight className="size-3.5 ml-1" aria-hidden="true" />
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
                  <CheckCircle2 className="size-5 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" aria-hidden="true" />
                ) : (
                  <AlertTriangle className="size-5 text-amber-500 shrink-0 mt-0.5" aria-hidden="true" />
                )}
                <div className="space-y-0.5">
                  <div className="font-semibold text-sm sm:text-base text-foreground text-balance">
                    {step4Done
                      ? isEn
                        ? "4. All Clear — No Issues"
                        : "৪. কোনো সমস্যা নেই — সব প্রস্তুত"
                      : isEn
                      ? `4. Resolve Warnings (${enToBnDigits(groupedIssues.length)} items)`
                      : `৪. সমস্যা সমাধান করুন (${enToBnDigits(groupedIssues.length)}টি বিষয়)`}
                  </div>
                  <p className="text-xs text-muted-foreground text-pretty leading-relaxed">
                    {step4Done
                      ? isEn
                        ? "All personnel and group data verified successfully."
                        : "সকল আনসার ও গ্রুপের প্রয়োজনীয় তথ্য নির্ভুলভাবে যাচাই সম্পন্ন।"
                      : isEn
                      ? "Resolving these items ensures 100% complete and verified reports."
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
                    className="flex items-center justify-between p-2.5 px-3 rounded-md bg-amber-500/5 border-l-2 border-l-amber-500 border-y border-r border-border/50 text-xs"
                  >
                    <div className="flex items-center gap-2 text-foreground">
                      <span className="size-1.5 rounded-full bg-amber-500 shrink-0" aria-hidden="true" />
                      <span className="font-medium">{issue.summaryBn}</span>
                    </div>

                    <Link
                      href={issue.href}
                      className="font-semibold text-primary hover:underline inline-flex items-center gap-1 focus-visible:ring-1 focus-visible:ring-ring rounded px-1"
                    >
                      <span>{isEn ? "Fix" : issue.actionTextBn}</span>
                      <ChevronRight className="size-3" aria-hidden="true" />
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
                <CheckCircle2 className="size-5 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" aria-hidden="true" />
              ) : (
                <Circle className="size-5 text-muted-foreground shrink-0 mt-0.5" aria-hidden="true" />
              )}
              <div className="space-y-0.5">
                <div className="font-semibold text-sm sm:text-base text-foreground text-balance">
                  {step5Done
                    ? isEn
                      ? "5. Report Ready for Export"
                      : "৫. রিপোর্ট ডাউনলোড করতে প্রস্তুত"
                    : isEn
                    ? "5. Report Export"
                    : "৫. রিপোর্ট ডাউনলোড"}
                </div>
                <p className="text-xs text-muted-foreground text-pretty leading-relaxed">
                  {isEn
                    ? "Download combined report and group rosters in PDF or Excel."
                    : "সম্মিলিত রিপোর্ট ও সকল গ্রুপের পৃথক তালিকা পিডিএফ বা এক্সেলে ডাউনলোড করুন।"}
                </p>
              </div>
            </div>

            <Button
              variant={step5Done ? "default" : "outline"}
              size="sm"
              nativeButton={false}
              render={
                <Link href="/reports">
                  <span>
                    {step5Done
                      ? isEn
                        ? "Download Report"
                        : "রিপোর্ট ডাউনলোড করুন"
                      : isEn
                      ? "View Reports"
                      : "রিপোর্ট দেখুন"}
                  </span>
                  <ChevronRight className="size-3.5 ml-1" aria-hidden="true" />
                </Link>
              }
            />
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
