import { redirect } from "next/navigation";
import { ShieldAlert, History } from "lucide-react";
import { getCurrentActor } from "@/server/auth";
import { hasPermission } from "@/domain/authorization";
import { listAuditLogsForAdmin } from "@/features/audit/services/audit-service";

export const dynamic = "force-dynamic";

export default async function AuditLogsPage() {
  const actor = await getCurrentActor();
  if (!actor) {
    redirect("/login");
  }

  if (!hasPermission(actor.role, "audit:view")) {
    return (
      <div
        role="alert"
        data-testid="permission-denied"
        className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-6 text-sm text-rose-700 dark:text-rose-300"
      >
        <div className="flex items-center gap-2 font-semibold">
          <ShieldAlert className="size-5" />
          <span>অনুমতি নেই (Access Denied — 403)</span>
        </div>
        <p className="mt-1 text-xs">
          অডিট লগ দেখার অনুমতি কেবল অ্যাডমিনের রয়েছে।
        </p>
      </div>
    );
  }

  const logs = await listAuditLogsForAdmin(actor, { limit: 100 });

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold tracking-tight text-foreground">
          সিস্টেম অডিট লগ (Audit Logs)
        </h2>
        <p className="text-sm text-muted-foreground">
          ব্যবহারকারী, ডাটা এবং সিস্টেম পরিবর্তনের অপরিবর্তনীয় ইতিহাস (সংবেদনশীল তথ্য স্বয়ংক্রিয়ভাবে গোপনকৃত)।
        </p>
      </div>

      <div className="overflow-hidden rounded-xl border border-border bg-card">
        <div className="flex items-center justify-between border-b border-border px-6 py-4">
          <div className="flex items-center gap-2">
            <History className="size-4 text-primary" />
            <h3 className="text-base font-semibold text-foreground">
              সাম্প্রতিক অডিট ইভেন্ট ({logs.length})
            </h3>
          </div>
        </div>

        {logs.length === 0 ? (
          <div className="p-8 text-center text-sm text-muted-foreground">
            এখনো কোনো অডিট ইভেন্ট রেকর্ড করা হয়নি।
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-border bg-muted/40 text-muted-foreground">
                <tr>
                  <th className="px-5 py-3 font-medium">সময় (UTC)</th>
                  <th className="px-5 py-3 font-medium">সম্পাদনকারী (Actor)</th>
                  <th className="px-5 py-3 font-medium">কার্যক্রম (Action)</th>
                  <th className="px-5 py-3 font-medium">এনটিটি (Entity)</th>
                  <th className="px-5 py-3 font-medium">পরিবর্তন (After State)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {logs.map((log) => (
                  <tr key={log.id} className="hover:bg-muted/20">
                    <td className="px-5 py-3 font-mono whitespace-nowrap text-muted-foreground">
                      {log.createdAt.toISOString()}
                    </td>
                    <td className="px-5 py-3">
                      <div className="font-medium text-foreground">
                        {log.actorName ?? "System"}
                      </div>
                      <div className="font-mono text-[11px] text-muted-foreground">
                        {log.actorEmail ?? log.actorUserId ?? "-"}
                      </div>
                    </td>
                    <td className="px-5 py-3 font-mono font-semibold text-primary">
                      {log.action}
                    </td>
                    <td className="px-5 py-3 font-mono text-muted-foreground">
                      {log.entityType}:{log.entityId}
                    </td>
                    <td className="max-w-md truncate px-5 py-3 font-mono text-[11px] text-muted-foreground">
                      {log.afterState ? JSON.stringify(log.afterState) : "-"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
