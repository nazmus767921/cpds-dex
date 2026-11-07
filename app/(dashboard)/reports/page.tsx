import { Suspense } from "react";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import {
  ShieldAlert,
  Building2,
  Calendar,
  Settings2,
  Eye,
  FileText,
  FileSpreadsheet,
  Archive,
} from "lucide-react";
import { getCurrentActor } from "@/server/auth";
import { hasPermission } from "@/domain/authorization";
import { getCurrentReportEvent } from "@/features/reports/services/report-event-service";
import { getCombinedReportData } from "@/features/reports/services/combined-report-service";
import { getAllGroupsReportData } from "@/features/reports/services/group-report-service";
import { listReportRuns } from "@/features/reports/services/snapshot-service";
import { groupReadinessIssues } from "@/features/reports/lib/issue-fix-links";
import { ReportCentreView } from "@/features/reports/components/report-centre-view";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

export const metadata = {
  title: "রিপোর্ট | CPDS DEX",
  description: "অফিসিয়াল রিপোর্ট তৈরি ও ডাউনলোড করুন",
};

function ReportCentreSkeleton() {
  return (
    <div className="space-y-6 pb-8" aria-busy="true" aria-label="রিপোর্ট সেন্টার লোড হচ্ছে">
      {/* Top Header — Static typography rendered immediately during prerender / loading */}
      <div>
        <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-foreground text-balance">
          রিপোর্ট
        </h1>
        <p className="text-xs sm:text-sm text-muted-foreground mt-0.5 text-pretty">
          প্রতিবেদন তৈরি, সরাসরি ডাউনলোড ও সংরক্ষিত কপি
        </p>
      </div>

      {/* ① চলতি অনুষ্ঠানের তথ্য Card Shell with Real Labels */}
      <Card className="border border-border shadow-none">
        <CardContent className="p-4 sm:p-5">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div className="space-y-1.5 flex-1">
              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold px-2 py-0.5 bg-primary/10 text-primary rounded-md">
                  চলতি অনুষ্ঠান
                </span>
                <Skeleton className="h-5 w-44 rounded-sm" />
              </div>
              <div className="text-xs text-muted-foreground flex flex-wrap items-center gap-x-3 gap-y-1">
                <span className="inline-flex items-center gap-1">
                  <Building2 className="size-3.5 text-muted-foreground/70" />
                  বিভাগ: <Skeleton className="h-3.5 w-24 rounded-sm inline-block" />
                </span>
                <span className="inline-flex items-center gap-1">
                  <Calendar className="size-3.5 text-muted-foreground/70" />
                  তারিখ: <Skeleton className="h-3.5 w-24 rounded-sm inline-block" />
                </span>
              </div>
            </div>
            <Button variant="outline" size="sm" disabled>
              <Settings2 className="size-3.5 mr-1" />
              <span>সম্পাদনা করুন</span>
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* ② রিপোর্ট ডাউনলোড Section with Static Cards and Targeted Skeletons */}
      <div className="space-y-3">
        <h2 className="text-sm font-semibold text-foreground/80">
          রিপোর্ট ডাউনলোড
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {/* Card 1: সম্মিলিত তালিকা */}
          <Card className="flex flex-col justify-between border border-border shadow-none">
            <CardHeader className="p-4 pb-2">
              <div className="flex items-center justify-between gap-2">
                <CardTitle className="text-base font-bold text-foreground">
                  সম্মিলিত তালিকা
                </CardTitle>
                <Badge variant="secondary" className="font-mono tabular-nums text-xs font-semibold">
                  <Skeleton className="h-3 w-8 inline-block align-middle" /> জন
                </Badge>
              </div>
              <CardDescription className="text-xs text-muted-foreground line-clamp-2 mt-1">
                ৪ স্তরের পদমর্যাদা অনুসারে সকল দায়িত্বশীল ও আনসারের পূর্ণাঙ্গ তালিকা
              </CardDescription>
            </CardHeader>
            <CardContent className="p-4 pt-2">
              <Button variant="secondary" size="sm" disabled className="w-full text-xs h-8 gap-1.5">
                <Eye className="size-3.5" />
                <span>তালিকায় নজর দিন (প্রিভিউ)</span>
              </Button>
            </CardContent>
            <CardFooter className="p-4 pt-0 flex gap-2">
              <Button variant="outline" size="sm" disabled className="flex-1 h-9 text-xs gap-1.5">
                <FileText className="size-3.5 text-rose-600 dark:text-rose-400" />
                <span>PDF</span>
              </Button>
              <Button variant="outline" size="sm" disabled className="flex-1 h-9 text-xs gap-1.5">
                <FileSpreadsheet className="size-3.5 text-emerald-600 dark:text-emerald-400" />
                <span>Excel</span>
              </Button>
            </CardFooter>
          </Card>

          {/* Card 2: শীর্ষ নেতৃত্ব ও গ্রুপ লিডার */}
          <Card className="flex flex-col justify-between border border-border shadow-none">
            <CardHeader className="p-4 pb-2">
              <div className="flex items-center justify-between gap-2">
                <CardTitle className="text-base font-bold text-foreground">
                  শীর্ষ নেতৃত্ব ও গ্রুপ লিডার
                </CardTitle>
                <Badge variant="secondary" className="font-mono tabular-nums text-xs font-semibold">
                  <Skeleton className="h-3 w-6 inline-block align-middle" /> জন
                </Badge>
              </div>
              <CardDescription className="text-xs text-muted-foreground line-clamp-2 mt-1">
                শুধুমাত্র উপ-প্রধান, সহকারী উপ-প্রধান ও গ্রুপ লিডারদের সমন্বয়ে প্রস্তুত তালিকা
              </CardDescription>
            </CardHeader>
            <CardContent className="p-4 pt-2">
              <div className="text-xs text-muted-foreground/80 py-2 border-y border-border/50 text-center font-medium">
                অফিসিয়াল ৩-স্তরের নেতৃত্ব তালিকা
              </div>
            </CardContent>
            <CardFooter className="p-4 pt-0 flex gap-2">
              <Button variant="outline" size="sm" disabled className="flex-1 h-9 text-xs gap-1.5">
                <FileText className="size-3.5 text-rose-600 dark:text-rose-400" />
                <span>PDF</span>
              </Button>
              <Button variant="outline" size="sm" disabled className="flex-1 h-9 text-xs gap-1.5">
                <FileSpreadsheet className="size-3.5 text-emerald-600 dark:text-emerald-400" />
                <span>Excel</span>
              </Button>
            </CardFooter>
          </Card>

          {/* Card 3: সকল গ্রুপ */}
          <Card className="flex flex-col justify-between border border-border shadow-none">
            <CardHeader className="p-4 pb-2">
              <div className="flex items-center justify-between gap-2">
                <CardTitle className="text-base font-bold text-foreground">
                  সকল গ্রুপ
                </CardTitle>
                <Badge variant="secondary" className="font-mono tabular-nums text-xs font-semibold">
                  <Skeleton className="h-3 w-6 inline-block align-middle" /> টি গ্রুপ
                </Badge>
              </div>
              <CardDescription className="text-xs text-muted-foreground line-clamp-2 mt-1">
                প্রত্যেকটি গ্রুপের আনসার তালিকা একক নথিতে বা জিপ ফাইলে
              </CardDescription>
            </CardHeader>
            <CardContent className="p-4 pt-2">
              <div className="text-xs text-muted-foreground">
                সকল সক্রিয় গ্রুপ এক ক্লিকে ডাউনলোড করুন
              </div>
            </CardContent>
            <CardFooter className="p-4 pt-0 grid grid-cols-3 gap-2">
              <Button variant="outline" size="sm" disabled className="h-9 text-xs gap-1 px-2">
                <FileText className="size-3.5 text-rose-600 dark:text-rose-400" />
                <span>PDF</span>
              </Button>
              <Button variant="outline" size="sm" disabled className="h-9 text-xs gap-1 px-2">
                <FileSpreadsheet className="size-3.5 text-emerald-600 dark:text-emerald-400" />
                <span>Excel</span>
              </Button>
              <Button variant="outline" size="sm" disabled className="h-9 text-xs gap-1 px-2">
                <Archive className="size-3.5 text-purple-600 dark:text-purple-400" />
                <span>ZIP</span>
              </Button>
            </CardFooter>
          </Card>

          {/* Card 4: একটি গ্রুপ */}
          <Card className="flex flex-col justify-between border border-border shadow-none">
            <CardHeader className="p-4 pb-2">
              <div className="flex items-center justify-between gap-2">
                <CardTitle className="text-base font-bold text-foreground">
                  একটি গ্রুপ
                </CardTitle>
                <Badge variant="outline" className="text-xs font-normal">
                  একক নির্বাচন
                </Badge>
              </div>
              <CardDescription className="text-xs text-muted-foreground line-clamp-2 mt-1">
                নির্দিষ্ট গ্রুপের আনসার তালিকা সরাসরি ডাউনলোড করুন
              </CardDescription>
            </CardHeader>
            <CardContent className="p-4 pt-2">
              <Button variant="outline" size="sm" disabled className="w-full text-xs h-9 justify-between">
                <span>গ্রুপ নির্বাচন করুন...</span>
              </Button>
            </CardContent>
            <CardFooter className="p-4 pt-0 flex gap-2">
              <Button variant="outline" size="sm" disabled className="flex-1 h-9 text-xs gap-1.5">
                <FileText className="size-3.5 text-rose-600 dark:text-rose-400" />
                <span>PDF</span>
              </Button>
              <Button variant="outline" size="sm" disabled className="flex-1 h-9 text-xs gap-1.5">
                <FileSpreadsheet className="size-3.5 text-emerald-600 dark:text-emerald-400" />
                <span>Excel</span>
              </Button>
            </CardFooter>
          </Card>
        </div>
      </div>
    </div>
  );
}

async function ReportsLoader() {
  await connection();
  const actor = await getCurrentActor();
  if (!actor) {
    redirect("/login");
  }

  if (!hasPermission(actor.role, "reports:view")) {
    return (
      <Alert variant="destructive" className="p-6">
        <ShieldAlert className="size-5 shrink-0" />
        <AlertTitle className="text-sm font-semibold">
          অনুমতি নেই
        </AlertTitle>
        <AlertDescription className="text-xs mt-1">
          রিপোর্ট দেখার অনুমতি আপনার একাউন্টে নেই।
        </AlertDescription>
      </Alert>
    );
  }

  const canConfigure = hasPermission(actor.role, "reports:configure");

  const [currentEvent, combinedPayload, allGroupsPayload, recentRunsResult] =
    await Promise.all([
      getCurrentReportEvent(actor),
      getCombinedReportData(actor, { includeRows: false }),
      getAllGroupsReportData(actor),
      listReportRuns({ page: 1, pageSize: 5 }, actor),
    ]);

  const groupIssuesList = allGroupsPayload.groups.map((g: { groupId: string; groupName: string; issues: unknown[] }) => ({
    groupId: g.groupId,
    groupName: g.groupName,
    issues: g.issues,
  }));

  const groupedIssues = groupReadinessIssues(
    combinedPayload.readiness.issues,
    groupIssuesList as any
  );

  return (
    <ReportCentreView
      initialEvent={currentEvent}
      canConfigure={canConfigure}
      combinedPayload={combinedPayload}
      allGroups={allGroupsPayload.groups}
      groupedIssues={groupedIssues}
      recentRuns={recentRunsResult.runs}
      personnelBadges={combinedPayload.personnelBadges || []}
    />
  );
}

export default function ReportsPage() {
  return (
    <Suspense fallback={<ReportCentreSkeleton />}>
      <ReportsLoader />
    </Suspense>
  );
}
