import { count, eq } from "drizzle-orm";
import Link from "next/link";
import {
  CheckCircle2,
  AlertCircle,
  Database,
  Shield,
  Users,
  UsersRound,
  UserCog,
  History,
  FileText,
} from "lucide-react";
import { checkDatabaseHealth, db } from "@/server/db";
import { auditLogs, groups, people, user } from "@/server/db/schema";
import { getCurrentActor } from "@/server/auth";
import {
  getPermissionsForRole,
  hasPermission,
  ROLE_LABELS_BN,
} from "@/domain/authorization";
import { buttonVariants } from "@/components/ui/button";
import { redirect } from "next/navigation";

export const dynamic = "force-dynamic";

async function getOperationalCounts() {
  try {
    const [[peopleCount], [groupsCount], [usersCount], [auditCount]] =
      await Promise.all([
        db
          .select({ value: count() })
          .from(people)
          .where(eq(people.status, "active")),
        db
          .select({ value: count() })
          .from(groups)
          .where(eq(groups.status, "active")),
        db.select({ value: count() }).from(user),
        db.select({ value: count() }).from(auditLogs),
      ]);

    return {
      activePeople: peopleCount?.value ?? 0,
      activeGroups: groupsCount?.value ?? 0,
      totalUsers: usersCount?.value ?? 0,
      totalAuditLogs: auditCount?.value ?? 0,
    };
  } catch {
    return {
      activePeople: 0,
      activeGroups: 0,
      totalUsers: 0,
      totalAuditLogs: 0,
    };
  }
}

export default async function DashboardPage() {
  const actor = await getCurrentActor();
  if (!actor) {
    redirect("/login");
  }

  const [dbHealth, stats] = await Promise.all([
    checkDatabaseHealth(),
    getOperationalCounts(),
  ]);

  const permissions = getPermissionsForRole(actor.role);

  return (
    <div className="space-y-8">
      {/* Banner Section */}
      <div className="rounded-xl border border-border bg-card p-6 shadow-xs">
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-2 rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-400">
              <span className="size-2 rounded-full bg-emerald-500" />
              ফেজ ১ — ডাটাবেজ, অথেনটিকেশন ও আরবিএসি সক্রিয়
            </div>
            <h2 className="text-2xl font-bold tracking-tight text-foreground">
              স্বাগতম, {actor.name} ({ROLE_LABELS_BN[actor.role]})
            </h2>
            <p className="text-sm text-muted-foreground">
              সার্ভার-নিয়ন্ত্রিত রোল ও পারমিশন (RBAC), পোস্টগ্রেস্কুয়েল স্কিমা এবং অডিট লগিং সক্রিয় রয়েছে।
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            {hasPermission(actor.role, "users:manage") && (
              <Link href="/users" className={buttonVariants({ variant: "outline" })}>
                <UserCog className="mr-1.5 size-4" />
                ব্যবহারকারী ব্যবস্থাপনা
              </Link>
            )}
            {hasPermission(actor.role, "audit:view") && (
              <Link href="/audit-logs" className={buttonVariants()}>
                <History className="mr-1.5 size-4" />
                অডিট লগ দেখুন
              </Link>
            )}
          </div>
        </div>
      </div>

      {/* Real Database Counts */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-lg border border-border bg-card p-5">
          <div className="flex items-center justify-between pb-2">
            <span className="text-xs font-medium text-muted-foreground">
              সক্রিয় ব্যক্তি রেকর্ড
            </span>
            <Users className="size-4 text-primary" />
          </div>
          <div className="mt-1 text-2xl font-bold text-foreground">
            {stats.activePeople}
          </div>
          <p className="mt-1 text-xs text-muted-foreground">
            কেন্দ্রীয় ব্যক্তি ডাটাবেজে সংরক্ষিত সক্রিয় প্রোফাইল
          </p>
        </div>

        <div className="rounded-lg border border-border bg-card p-5">
          <div className="flex items-center justify-between pb-2">
            <span className="text-xs font-medium text-muted-foreground">
              সক্রিয় গ্রুপ সংখ্যা
            </span>
            <UsersRound className="size-4 text-primary" />
          </div>
          <div className="mt-1 text-2xl font-bold text-foreground">
            {stats.activeGroups}
          </div>
          <p className="mt-1 text-xs text-muted-foreground">
            গ্রুপ লিডার ও রোস্টারভিত্তিক সক্রিয় গ্রুপ
          </p>
        </div>

        <div className="rounded-lg border border-border bg-card p-5">
          <div className="flex items-center justify-between pb-2">
            <span className="text-xs font-medium text-muted-foreground">
              নিবন্ধিত ব্যবহারকারী
            </span>
            <UserCog className="size-4 text-primary" />
          </div>
          <div className="mt-1 text-2xl font-bold text-foreground">
            {stats.totalUsers}
          </div>
          <p className="mt-1 text-xs text-muted-foreground">
            অ্যাডমিন, এডিটর ও ভিউয়ার অ্যাকাউন্ট
          </p>
        </div>

        <div className="rounded-lg border border-border bg-card p-5">
          <div className="flex items-center justify-between pb-2">
            <span className="text-xs font-medium text-muted-foreground">
              অডিট ইভেন্ট রেকর্ড
            </span>
            <History className="size-4 text-primary" />
          </div>
          <div className="mt-1 text-2xl font-bold text-foreground">
            {stats.totalAuditLogs}
          </div>
          <p className="mt-1 text-xs text-muted-foreground">
            সিস্টেম ও ডাটা পরিবর্তনের অপরিবর্তনীয় অডিট ট্রেইল
          </p>
        </div>
      </div>

      {/* Role Permissions & System Health */}
      <div className="grid gap-4 md:grid-cols-2">
        <div className="rounded-xl border border-border bg-card p-6">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="text-base font-semibold text-foreground">
              আপনার অনুমোদিত কর্মপরিধি (RBAC Permissions)
            </h3>
            <Shield className="size-4 text-primary" />
          </div>
          <p className="mb-4 text-xs text-muted-foreground">
            বর্তমান ভূমিকা:{" "}
            <span className="font-semibold text-foreground">
              {ROLE_LABELS_BN[actor.role]} ({actor.role})
            </span>
          </p>
          <div className="flex flex-wrap gap-1.5">
            {permissions.map((perm) => (
              <span
                key={perm}
                className="rounded-md border border-border bg-background px-2.5 py-1 font-mono text-xs text-foreground"
              >
                {perm}
              </span>
            ))}
          </div>
        </div>

        <div className="rounded-xl border border-border bg-card p-6">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="text-base font-semibold text-foreground">
              ডাটাবেজ ও রেফারেন্স স্ট্যাটাস
            </h3>
            <Database className="size-4 text-primary" />
          </div>
          <div className="space-y-3 text-xs">
            <div className="flex items-center gap-2">
              {dbHealth.connected ? (
                <>
                  <CheckCircle2 className="size-4 text-emerald-600" />
                  <span className="font-medium text-foreground">
                    পোস্টগ্রেস্কুয়েল সংযুক্ত ({dbHealth.latencyMs}ms)
                  </span>
                </>
              ) : (
                <>
                  <AlertCircle className="size-4 text-amber-600" />
                  <span className="font-medium text-foreground">
                    ডাটাবেজ সংযোগ অপেক্ষমান
                  </span>
                </>
              )}
            </div>
            <div className="flex items-center gap-2 text-muted-foreground">
              <FileText className="size-4 text-primary" />
              <span>
                রেফারেন্স পিডিএফ সংরক্ষিত: <code>docs/references/format.pdf</code> এবং{" "}
                <code>docs/references/combined-report.pdf</code>
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
