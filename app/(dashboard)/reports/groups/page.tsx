import { requirePermission } from "@/server/authorization";
import { getAllGroupsReportData } from "@/features/reports/services/group-report-service";
import { GroupExportDialog } from "@/features/reports/components/group-export-dialog";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Users,
  Eye,
  ShieldCheck,
  AlertTriangle,
  FolderArchive,
  ArrowRight,
} from "lucide-react";
import Link from "next/link";
import { enToBnDigits } from "@/domain/reports/badge-type-mapper";

export const metadata = {
  title: "গ্রুপ রিপোর্ট ডিরেক্টরি | CPDS",
};

export default async function GroupReportsDirectoryPage() {
  const actor = await requirePermission("reports:view");
  const payload = await getAllGroupsReportData(actor);

  const groupsNeedingAssistant = payload.groups.filter((g) =>
    g.issues.some((i) => i.code === "GROUP_MISSING_ASSISTANT_LEADER")
  ).length;

  return (
    <div className="space-y-6">
      {/* Top Header & Bulk Export Action Toolbar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-foreground flex items-center gap-2">
            <FolderArchive className="h-6 w-6 text-primary" />
            <span>গ্রুপ রিপোর্ট ডিরেক্টরি</span>
          </h1>
          <p className="text-xs sm:text-sm text-muted-foreground mt-1">
            প্রতিটি সক্রিয় গ্রুপের জন্য আলাদা রিপোর্ট এবং একসাথে সকল গ্রুপের সমন্বিত এক্সেল বা পিডিএফ ডাউনলোড করুন।
          </p>
        </div>

        <div className="flex items-center gap-3">
          <GroupExportDialog
            mode="all"
            disabled={payload.totalGroups === 0}
            initialMetadata={payload.metadata}
          />
        </div>
      </div>

      {/* Summary KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-xs font-semibold text-muted-foreground flex items-center gap-1.5">
              <Users className="h-4 w-4 text-primary" />
              <span>মোট সক্রিয় গ্রুপ</span>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold font-mono text-foreground">
              {enToBnDigits(payload.totalGroups)}
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              সকল গ্রুপে পৃথক এক্সেল শীট প্রস্তুত
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-xs font-semibold text-muted-foreground flex items-center gap-1.5">
              <ShieldCheck className="h-4 w-4 text-emerald-600" />
              <span>মোট অন্তর্ভুক্ত সদস্য</span>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold font-mono text-emerald-700 dark:text-emerald-400">
              {enToBnDigits(payload.totalMembers)}
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              সদস্য তালিকায় পদমর্যাদা অনুসারে সজ্জিত
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-xs font-semibold text-muted-foreground flex items-center gap-1.5">
              <AlertTriangle className="h-4 w-4 text-amber-600" />
              <span>সহকারী লিডার প্রয়োজন</span>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold font-mono text-amber-600">
              {enToBnDigits(groupsNeedingAssistant)}
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              সহকারী গ্রুপ লিডারবিহীন গ্রুপের সংখ্যা
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Groups List Table */}
      <Card>
        <CardHeader className="border-b bg-muted/20 pb-3">
          <CardTitle className="text-base font-bold">
            সকল সক্রিয় গ্রুপের তালিকা ও ডাউনলোড অবস্থা
          </CardTitle>
        </CardHeader>
        <CardContent className="p-0 overflow-x-auto">
          <Table>
            <TableHeader className="bg-muted/40">
              <TableRow>
                <TableHead className="w-12 text-center">#</TableHead>
                <TableHead>ফাইলের নাম</TableHead>
                <TableHead>গ্রুপ লিডার</TableHead>
                <TableHead>সহকারী গ্রুপ লিডার</TableHead>
                <TableHead className="text-center">সদস্য সংখ্যা</TableHead>
                <TableHead className="text-center">অবস্থা</TableHead>
                <TableHead className="text-right pr-6">
                  <span className="sr-only">আরও অপশন</span>
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {payload.groups.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={7} className="h-24 text-center text-muted-foreground">
                    কোনো সক্রিয় গ্রুপ পাওয়া যায়নি।
                  </TableCell>
                </TableRow>
              ) : (
                payload.groups.map((group, index) => {
                  const hasIssues = group.issues.length > 0;
                  return (
                    <TableRow key={group.groupId}>
                      <TableCell className="text-center font-mono font-medium text-muted-foreground">
                        {enToBnDigits(index + 1)}
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline" className="font-mono bg-muted font-bold text-xs">
                          {group.exportSlug}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <div className="font-medium text-foreground">
                          {group.leader?.name || <span className="text-destructive">লিডার নেই</span>}
                        </div>
                        <div className="text-xs text-muted-foreground font-mono">
                          ব্যাজ: {group.leader?.badgeNo || "নেই"}
                        </div>
                      </TableCell>
                      <TableCell>
                        {group.assistantLeader ? (
                          <div>
                            <div className="font-medium text-foreground">
                              {group.assistantLeader.name}
                            </div>
                            <div className="text-xs text-muted-foreground font-mono">
                              ব্যাজ: {group.assistantLeader.badgeNo || "নেই"}
                            </div>
                          </div>
                        ) : (
                          <span className="text-xs text-amber-600 font-medium">নির্ধারিত নেই</span>
                        )}
                      </TableCell>
                      <TableCell className="text-center font-mono font-bold">
                        {enToBnDigits(group.totalMembers)}
                      </TableCell>
                      <TableCell className="text-center">
                        {!hasIssues ? (
                          <Badge variant="secondary" className="bg-emerald-500/10 text-emerald-800 dark:text-emerald-400 border-emerald-500/20 text-xs">
                            প্রস্তুত
                          </Badge>
                        ) : (
                          <Badge variant="secondary" className="bg-amber-500/10 text-amber-800 dark:text-amber-400 border-amber-500/20 text-xs">
                            ঠিক করা দরকার
                          </Badge>
                        )}
                      </TableCell>
                      <TableCell className="text-right pr-6">
                        <Button
                          variant="outline"
                          size="sm"
                          nativeButton={false}
                          render={
                            <Link href={`/reports/groups/${group.groupId}`} className="flex items-center gap-1.5 font-bold">
                              <Eye className="h-3.5 w-3.5" />
                              <span>প্রিভিউ</span>
                              <ArrowRight className="h-3 w-3" />
                            </Link>
                          }
                        />
                      </TableCell>
                    </TableRow>
                  );
                })
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
