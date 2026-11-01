"use client";

import { useEffect } from "react";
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
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";
import {
  hasPermission,
  ROLE_LABELS_BN,
  type Permission,
  type Role,
} from "@/domain/authorization";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";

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
  {
    title: "Report History",
    banglaTitle: "প্রতিবেদন ইতিহাস",
    href: "/reports/history",
    icon: History,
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
    title: "Designations",
    banglaTitle: "পদবি ক্যাটালগ",
    href: "/designations",
    icon: ShieldCheck,
    requiredPermission: "people:view",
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

export interface AppSidebarProps {
  className?: string;
  actorRole?: Role;
  mobileOpen?: boolean;
  onCloseMobile?: () => void;
}

export function AppSidebar({
  className,
  actorRole,
  mobileOpen = false,
  onCloseMobile,
}: AppSidebarProps) {
  const pathname = usePathname();

  // Close mobile drawer on route change
  useEffect(() => {
    if (mobileOpen && onCloseMobile) {
      onCloseMobile();
    }
  }, [pathname]);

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

  const sidebarContent = (
    <div className="flex h-full flex-col">
      {/* Brand Header */}
      <div className="flex h-16 shrink-0 items-center justify-between border-b border-sidebar-border px-5">
        <div className="flex items-center gap-3">
          <div className="flex size-9 items-center justify-center rounded-lg bg-primary text-primary-foreground shadow-xs">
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
        {onCloseMobile && (
          <Button
            variant="ghost"
            size="icon-sm"
            onClick={onCloseMobile}
            className="md:hidden"
            aria-label="সাইডবার মেনু বন্ধ করুন"
          >
            <X className="size-4" />
          </Button>
        )}
      </div>

      {/* Navigation Sections */}
      <div className="flex-1 overflow-y-auto px-3 py-4">
        <div className="space-y-6">
          <div>
            <div className="px-3 pb-2 text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
              প্রধান মেনু
            </div>
            <nav aria-label="প্রধান মেনু" className="space-y-1">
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
                      "flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sidebar-ring",
                      isActive
                        ? "bg-sidebar-accent font-semibold text-sidebar-accent-foreground shadow-2xs"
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
              <nav aria-label="প্রশাসন ও অডিট" className="space-y-1">
                {visibleAdminItems.map((item) => {
                  const isActive = pathname.startsWith(item.href);
                  const Icon = item.icon;
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      className={cn(
                        "flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sidebar-ring",
                        isActive
                          ? "bg-sidebar-accent font-semibold text-sidebar-accent-foreground shadow-2xs"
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
    </div>
  );

  return (
    <>
      {/* Desktop Sidebar (hidden on small viewports) */}
      <aside
        className={cn(
          "hidden md:flex h-screen w-64 flex-col border-r border-sidebar-border bg-sidebar text-sidebar-foreground shrink-0",
          className
        )}
      >
        {sidebarContent}
      </aside>

      {/* Mobile Drawer using shadcn Sheet Primitive */}
      <Sheet
        open={mobileOpen}
        onOpenChange={(open) => {
          if (!open && onCloseMobile) onCloseMobile();
        }}
      >
        <SheetContent
          side="left"
          showCloseButton={false}
          className="p-0 w-72 max-w-[80vw] bg-sidebar text-sidebar-foreground border-sidebar-border"
        >
          <SheetHeader className="sr-only">
            <SheetTitle>মোবাইল সাইডবার নেভিগেশন</SheetTitle>
          </SheetHeader>
          {sidebarContent}
        </SheetContent>
      </Sheet>
    </>
  );
}
