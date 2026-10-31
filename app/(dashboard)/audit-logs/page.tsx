import { redirect } from "next/navigation";
import { ShieldAlert, History } from "lucide-react";
import { getCurrentActor } from "@/server/auth";
import { hasPermission } from "@/domain/authorization";
import { listAuditLogsForAdmin } from "@/features/audit/services/audit-service";
import {
  Card,
  CardHeader,
  CardTitle,
  CardContent,
} from "@/components/ui/card";
import {
  Table,
  TableHeader,
  TableBody,
  TableHead,
  TableRow,
  TableCell,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertTitle, AlertDescription } from "@/components/ui/alert";

export const dynamic = "force-dynamic";

export default async function AuditLogsPage() {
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
          অনুমতি নেই (Access Denied — 403)
        </AlertTitle>
        <AlertDescription className="text-xs mt-1">
          অডিট লগ দেখার অনুমতি কেবল অ্যাডমিনের রয়েছে।
        </AlertDescription>
      </Alert>
    );
  }

  const logs = await listAuditLogsForAdmin(actor, { limit: 100 });

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-foreground">
          সিস্টেম অডিট লগ (Audit Logs)
        </h2>
        <p className="text-xs sm:text-sm text-muted-foreground mt-1 leading-relaxed">
          ব্যবহারকারী, ডাটা এবং সিস্টেম পরিবর্তনের অপরিবর্তনীয় ইতিহাস (সংবেদনশীল তথ্য স্বয়ংক্রিয়ভাবে গোপনকৃত)।
        </p>
      </div>

      <Card>
        <CardHeader className="border-b border-border px-5 sm:px-6 py-4">
          <div className="flex items-center gap-2">
            <History className="size-4 text-primary" />
            <CardTitle className="text-base">
              সাম্প্রতিক অডিট ইভেন্ট ({logs.length})
            </CardTitle>
          </div>
        </CardHeader>

        <CardContent className="p-0">
          {logs.length === 0 ? (
            <div className="p-12 text-center text-sm text-muted-foreground">
              এখনো কোনো অডিট ইভেন্ট রেকর্ড করা হয়নি। নতুন কোনো ব্যবহারকারী তৈরি বা পরিবর্তন করা হলে স্বয়ংক্রিয়ভাবে এখানে লগ যুক্ত হবে।
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow className="bg-muted/40 text-xs">
                  <TableHead className="px-5 py-3 font-medium text-muted-foreground">সময় (UTC)</TableHead>
                  <TableHead className="px-5 py-3 font-medium text-muted-foreground">সম্পাদনকারী (Actor)</TableHead>
                  <TableHead className="px-5 py-3 font-medium text-muted-foreground">কার্যক্রম (Action)</TableHead>
                  <TableHead className="px-5 py-3 font-medium text-muted-foreground">এনটিটি (Entity)</TableHead>
                  <TableHead className="px-5 py-3 font-medium text-muted-foreground">পরিবর্তন (After State)</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {logs.map((log) => {
                  const stateString = log.afterState
                    ? JSON.stringify(log.afterState)
                    : null;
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
                      <TableCell className="px-5 py-3 font-mono text-[11px] text-muted-foreground max-w-xs sm:max-w-md">
                        {stateString ? (
                          <details className="group cursor-pointer">
                            <summary className="truncate text-foreground/80 hover:text-foreground font-mono focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring rounded">
                              {stateString}
                            </summary>
                            <pre className="mt-2 whitespace-pre-wrap rounded bg-muted/50 p-2 text-[10px] text-foreground border border-border overflow-x-auto max-h-40">
                              {JSON.stringify(log.afterState, null, 2)}
                            </pre>
                          </details>
                        ) : (
                          "-"
                        )}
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
