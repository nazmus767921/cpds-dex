"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  Users,
  FileSpreadsheet,
  UsersRound,
  FileText,
  Files,
  UserCog,
  History,
  Settings,
  ShieldCheck,
} from "lucide-react";
import { cn } from "@/lib/utils";
import {
  hasPermission,
  ROLE_LABELS_BN,
  type Permission,
  type Role,
} from "@/domain/authorization";

interface NavItem {
  title: string;
  banglaTitle: string;
  href: string;
  icon: typeof LayoutDashboard;
  requiredPermission?: Permission;
}

const mainNavItems: NavItem[] = [
  {
    title: "Dashboard",
    banglaTitle: "ড্যাশবোর্ড",
    href: "/dashboard",
    icon: LayoutDashboard,
  },
  {
    title: "People Directory",
    banglaTitle: "ব্যক্তি তালিকা",
    href: "/people",
    icon: Users,
    requiredPermission: "people:view",
  },
  {
    title: "CSV Import",
    banglaTitle: "সিএসভি ইম্পোর্ট",
    href: "/imports",
    icon: FileSpreadsheet,
    requiredPermission: "imports:manage",
  },
  {
    title: "Group Management",
    banglaTitle: "গ্রুপ ব্যবস্থাপনা",
    href: "/groups",
    icon: UsersRound,
    requiredPermission: "groups:view",
  },
  {
    title: "Combined Report",
    banglaTitle: "সম্মিলিত রিপোর্ট",
    href: "/reports/combined",
    icon: FileText,
    requiredPermission: "reports:view",
  },
  {
    title: "Group Reports",
    banglaTitle: "গ্রুপ রিপোর্ট",
    href: "/reports/groups",
    icon: Files,
    requiredPermission: "reports:view",
  },
];

const adminNavItems: NavItem[] = [
  {
    title: "User Management",
    banglaTitle: "ব্যবহারকারী ব্যবস্থাপনা",
    href: "/users",
    icon: UserCog,
    requiredPermission: "users:manage",
  },
  {
    title: "Audit Logs",
    banglaTitle: "অডিট লগ",
    href: "/audit-logs",
    icon: History,
    requiredPermission: "audit:view",
  },
  {
    title: "Settings",
    banglaTitle: "সিস্টেম সেটিংস",
    href: "/settings",
    icon: Settings,
    requiredPermission: "settings:manage",
  },
];

export function AppSidebar({
  className,
  actorRole,
}: {
  className?: string;
  actorRole?: Role;
}) {
  const pathname = usePathname();

  const visibleMainItems = mainNavItems.filter((item) =>
    !item.requiredPermission || !actorRole
      ? true
      : hasPermission(actorRole, item.requiredPermission)
  );

  const visibleAdminItems = adminNavItems.filter((item) =>
    !item.requiredPermission
      ? true
      : actorRole
        ? hasPermission(actorRole, item.requiredPermission)
        : false
  );

  return (
    <aside
      className={cn(
        "flex h-screen w-64 flex-col border-r border-sidebar-border bg-sidebar text-sidebar-foreground",
        className
      )}
    >
      {/* Brand Header */}
      <div className="flex h-16 shrink-0 items-center gap-3 border-b border-sidebar-border px-5">
        <div className="flex size-9 items-center justify-center rounded-md bg-primary text-primary-foreground shadow-sm">
          <ShieldCheck className="size-5" />
        </div>
        <div className="flex flex-col">
          <span className="text-sm font-bold tracking-tight text-foreground">
            আনসার ডিভিশন
          </span>
          <span className="text-[11px] text-muted-foreground">
            রেকর্ড ও রিপোর্টিং সিস্টেম
          </span>
        </div>
      </div>

      {/* Navigation Sections */}
      <div className="flex-1 overflow-y-auto px-3 py-4">
        <div className="space-y-6">
          <div>
            <div className="px-3 pb-2 text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
              প্রধান মেনু
            </div>
            <nav className="space-y-1">
              {visibleMainItems.map((item) => {
                const isActive =
                  pathname === item.href ||
                  (item.href !== "/dashboard" && pathname.startsWith(item.href));
                const Icon = item.icon;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={cn(
                      "flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors",
                      isActive
                        ? "bg-sidebar-accent font-semibold text-sidebar-accent-foreground"
                        : "text-sidebar-foreground/75 hover:bg-sidebar-accent/50 hover:text-sidebar-foreground"
                    )}
                  >
                    <Icon className="size-4 shrink-0 text-primary" />
                    <span className="flex-1 truncate">{item.banglaTitle}</span>
                    <span className="text-[10px] text-muted-foreground">
                      {item.title}
                    </span>
                  </Link>
                );
              })}
            </nav>
          </div>

          {visibleAdminItems.length > 0 && (
            <div>
              <div className="px-3 pb-2 text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
                প্রশাসন ও অডিট
              </div>
              <nav className="space-y-1">
                {visibleAdminItems.map((item) => {
                  const isActive = pathname.startsWith(item.href);
                  const Icon = item.icon;
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      className={cn(
                        "flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors",
                        isActive
                          ? "bg-sidebar-accent font-semibold text-sidebar-accent-foreground"
                          : "text-sidebar-foreground/75 hover:bg-sidebar-accent/50 hover:text-sidebar-foreground"
                      )}
                    >
                      <Icon className="size-4 shrink-0 text-muted-foreground" />
                      <span className="flex-1 truncate">{item.banglaTitle}</span>
                      <span className="text-[10px] text-muted-foreground">
                        {item.title}
                      </span>
                    </Link>
                  );
                })}
              </nav>
            </div>
          )}
        </div>
      </div>

      {/* System Footer Info */}
      <div className="border-t border-sidebar-border p-3 text-center">
        <div className="text-[11px] text-muted-foreground">
          {actorRole
            ? `ভূমিকা: ${ROLE_LABELS_BN[actorRole]} (${actorRole})`
            : "সিপিডিএস ভি১.০ • প্রোডাকশন রেডি"}
        </div>
      </div>
    </aside>
  );
}
