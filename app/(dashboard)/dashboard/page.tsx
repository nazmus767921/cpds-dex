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
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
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
    <div className="space-y-6 sm:space-y-8">
      {/* Banner Section */}
      <Card>
        <CardContent className="p-5 sm:p-6">
          <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
            <div className="space-y-1.5">
              <Badge variant="success" className="gap-2">
                <span className="size-2 rounded-full bg-emerald-500" />
                ফেজ ১ — ডাটাবেজ, অথেনটিকেশন ও আরবিএসি সক্রিয়
              </Badge>
              <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-foreground">
                স্বাগতম, {actor.name} ({ROLE_LABELS_BN[actor.role]})
              </h2>
              <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
                সার্ভার-নিয়ন্ত্রিত ভূমিকা ও অনুমতি (RBAC), পোস্টগ্রেস্কুয়েল স্কিমা এবং অপরিবর্তনীয় অডিট লগিং সক্রিয় রয়েছে।
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2.5">
              {hasPermission(actor.role, "users:manage") && (
                <Link
                  href="/users"
                  className={buttonVariants({ variant: "outline", size: "sm" })}
                >
                  <UserCog className="mr-1.5 size-4" />
                  ব্যবহারকারী ব্যবস্থাপনা
                </Link>
              )}
              {hasPermission(actor.role, "audit:view") && (
                <Link
                  href="/audit-logs"
                  className={buttonVariants({ size: "sm" })}
                >
                  <History className="mr-1.5 size-4" />
                  অডিট লগ দেখুন
                </Link>
              )}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Real Database Counts */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2 p-5">
            <CardDescription className="font-medium text-muted-foreground">
              সক্রিয় ব্যক্তি রেকর্ড
            </CardDescription>
            <Users className="size-4 text-primary" />
          </CardHeader>
          <CardContent className="px-5 pb-5">
            <div className="text-2xl font-bold text-foreground font-mono tabular-nums">
              {stats.activePeople}
            </div>
            <p className="mt-1 text-xs text-muted-foreground">
              কেন্দ্রীয় ব্যক্তি ডাটাবেজে সংরক্ষিত সক্রিয় প্রোফাইল
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2 p-5">
            <CardDescription className="font-medium text-muted-foreground">
              সক্রিয় গ্রুপ সংখ্যা
            </CardDescription>
            <UsersRound className="size-4 text-primary" />
          </CardHeader>
          <CardContent className="px-5 pb-5">
            <div className="text-2xl font-bold text-foreground font-mono tabular-nums">
              {stats.activeGroups}
            </div>
            <p className="mt-1 text-xs text-muted-foreground">
              গ্রুপ লিডার ও রোস্টারভিত্তিক সক্রিয় গ্রুপ
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2 p-5">
            <CardDescription className="font-medium text-muted-foreground">
              নিবন্ধিত ব্যবহারকারী
            </CardDescription>
            <UserCog className="size-4 text-primary" />
          </CardHeader>
          <CardContent className="px-5 pb-5">
            <div className="text-2xl font-bold text-foreground font-mono tabular-nums">
              {stats.totalUsers}
            </div>
            <p className="mt-1 text-xs text-muted-foreground">
              অ্যাডমিন, এডিটর ও ভিউয়ার অ্যাকাউন্ট
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2 p-5">
            <CardDescription className="font-medium text-muted-foreground">
              অডিট ইভেন্ট রেকর্ড
            </CardDescription>
            <History className="size-4 text-primary" />
          </CardHeader>
          <CardContent className="px-5 pb-5">
            <div className="text-2xl font-bold text-foreground font-mono tabular-nums">
              {stats.totalAuditLogs}
            </div>
            <p className="mt-1 text-xs text-muted-foreground">
              সিস্টেম ও ডাটা পরিবর্তনের অপরিবর্তনীয় অডিট ট্রেইল
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Role Permissions & System Health */}
      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader className="p-5 sm:p-6 pb-3">
            <div className="flex items-center justify-between">
              <CardTitle className="text-base">
                আপনার অনুমোদিত কর্মপরিধি (RBAC Permissions)
              </CardTitle>
              <Shield className="size-4 text-primary" />
            </div>
            <CardDescription>
              বর্তমান ভূমিকা:{" "}
              <span className="font-semibold text-foreground">
                {ROLE_LABELS_BN[actor.role]} ({actor.role})
              </span>
            </CardDescription>
          </CardHeader>
          <CardContent className="px-5 sm:px-6 pb-6">
            <div className="flex flex-wrap gap-1.5">
              {permissions.map((perm) => (
                <Badge
                  key={perm}
                  variant="outline"
                  className="rounded-md font-mono text-[11px]"
                >
                  {perm}
                </Badge>
              ))}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="p-5 sm:p-6 pb-3">
            <div className="flex items-center justify-between">
              <CardTitle className="text-base">
                ডাটাবেজ ও রেফারেন্স স্ট্যাটাস
              </CardTitle>
              <Database className="size-4 text-primary" />
            </div>
          </CardHeader>
          <CardContent className="px-5 sm:px-6 pb-6">
            <div className="space-y-3 text-xs">
              <div className="flex items-center gap-2">
                {dbHealth.connected ? (
                  <>
                    <CheckCircle2 className="size-4 text-emerald-600 dark:text-emerald-400" />
                    <span className="font-medium text-foreground">
                      পোস্টগ্রেস্কুয়েল সংযুক্ত ({dbHealth.latencyMs}ms)
                    </span>
                  </>
                ) : (
                  <>
                    <AlertCircle className="size-4 text-amber-600 dark:text-amber-400" />
                    <span className="font-medium text-foreground">
                      ডাটাবেজ সংযোগ অপেক্ষমান
                    </span>
                  </>
                )}
              </div>
              <div className="flex items-start gap-2 text-muted-foreground leading-relaxed">
                <FileText className="size-4 text-primary shrink-0 mt-0.5" />
                <span>
                  রেফারেন্স পিডিএফ সংরক্ষিত: <code className="bg-muted px-1 py-0.5 rounded text-[11px]">docs/references/format.pdf</code> এবং{" "}
                  <code className="bg-muted px-1 py-0.5 rounded text-[11px]">docs/references/combined-report.pdf</code>
                </span>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
