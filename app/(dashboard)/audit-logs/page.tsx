import { redirect } from "next/navigation";
import { ShieldAlert, History } from "lucide-react";
import { getCurrentActor } from "@/server/auth";
import { hasPermission } from "@/domain/authorization";
import { listAuditLogsForAdmin } from "@/features/audit/services/audit-service";
import { Alert, AlertTitle, AlertDescription } from "@/components/ui/alert";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableHeader,
  TableRow,
  TableHead,
  TableBody,
  TableCell,
} from "@/components/ui/table";
import { AuditSearchFilterBar } from "@/features/audit/components/audit-search-filter-bar";
import { AuditDiffViewer } from "@/features/audit/components/audit-diff-viewer";
import { AdminSubNav } from "@/components/admin/admin-sub-nav";
import { enToBnDigits } from "@/domain/reports/badge-type-mapper";
import { EmptyState } from "@/components/ui/empty-state";

export const dynamic = "force-dynamic";

interface AuditLogsPageProps {
  searchParams: Promise<{
    search?: string;
    entityType?: string;
    action?: string;
  }>;
}

export default async function AuditLogsPage(props: AuditLogsPageProps) {
  const actor = await getCurrentActor();
  if (!actor) {
    redirect("/login");
  }

  if (!hasPermission(actor.role, "audit:view")) {
    return (
      <Alert
        variant="destructive"
        data-testid="permission-denied"
        className="p-6"
      >
        <ShieldAlert className="size-5 shrink-0" />
        <AlertTitle className="text-sm font-semibold">
          অনুমতি নেই
        </AlertTitle>
        <AlertDescription className="text-xs mt-1">
          অডিট লগ দেখার অনুমতি কেবল অ্যাডমিনের রয়েছে।
        </AlertDescription>
      </Alert>
    );
  }

  const resolvedParams = await props.searchParams;

  const logs = await listAuditLogsForAdmin(actor, {
    limit: 100,
    search: resolvedParams.search,
    entityType: resolvedParams.entityType,
    action: resolvedParams.action,
  });

  return (
    <div className="space-y-6">
      <AdminSubNav />

      <div>
        <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-foreground">
          সিস্টেম অডিট লগ
        </h2>
        <p className="text-xs sm:text-sm text-muted-foreground mt-1 leading-relaxed">
          ব্যবহারকারী, ডাটা এবং সিস্টেম পরিবর্তনের অপরিবর্তনীয় ইতিহাস (সংবেদনশীল তথ্য স্বয়ংক্রিয়ভাবে গোপনকৃত)।
        </p>
      </div>

      <AuditSearchFilterBar />

      <Card>
        <CardHeader className="border-b border-border px-5 sm:px-6 py-4">
          <div className="flex items-center gap-2">
            <History className="size-4 text-primary" />
            <CardTitle className="text-base">
              অডিট ইভেন্ট তালিকা ({enToBnDigits(logs.length)}টি)
            </CardTitle>
          </div>
        </CardHeader>

        <CardContent className="p-0">
          {logs.length === 0 ? (
            <EmptyState
              icon={History}
              title="কোনো অডিট লগ পাওয়া যায়নি"
              description="অনুসন্ধানের ফিল্টার পরিবর্তন করুন অথবা রিসেট করুন।"
              action={{
                label: "ফিল্টার রিসেট করুন",
                href: "/audit-logs",
              }}
              className="border-0 shadow-none py-10"
            />
          ) : (
            <Table>
              <TableHeader>
                <TableRow className="bg-muted/40 text-xs">
                  <TableHead className="px-5 py-3 font-medium text-muted-foreground">সময়</TableHead>
                  <TableHead className="px-5 py-3 font-medium text-muted-foreground">সম্পাদনকারী</TableHead>
                  <TableHead className="px-5 py-3 font-medium text-muted-foreground">কার্যক্রম</TableHead>
                  <TableHead className="px-5 py-3 font-medium text-muted-foreground">এনটিটি</TableHead>
                  <TableHead className="px-5 py-3 font-medium text-muted-foreground">পরিবর্তন</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {logs.map((log) => {
                  return (
                    <TableRow key={log.id}>
                      <TableCell className="px-5 py-3 font-mono whitespace-nowrap text-muted-foreground tabular-nums text-xs">
                        {log.createdAt.toISOString()}
                      </TableCell>
                      <TableCell className="px-5 py-3">
                        <div className="font-medium text-foreground text-xs">
                          {log.actorName ?? "System"}
                        </div>
                        <div className="font-mono text-[11px] text-muted-foreground">
                          {log.actorEmail ?? log.actorUserId ?? "-"}
                        </div>
                      </TableCell>
                      <TableCell className="px-5 py-3">
                        <Badge variant="outline" className="font-mono text-[11px] text-primary border-primary/30">
                          {log.action}
                        </Badge>
                      </TableCell>
                      <TableCell className="px-5 py-3 font-mono text-muted-foreground text-xs">
                        {log.entityType}:{log.entityId}
                      </TableCell>
                      <TableCell className="px-5 py-3 max-w-xs sm:max-w-md">
                        <AuditDiffViewer
                          beforeState={log.beforeState}
                          afterState={log.afterState}
                        />
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
