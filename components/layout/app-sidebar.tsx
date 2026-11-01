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
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";

interface NavItem {
  titleBn: string;
  href: string;
  icon: typeof LayoutDashboard;
  requiredPermission?: Permission;
}

const mainNavItems: NavItem[] = [
  {
    titleBn: "ড্যাশবোর্ড",
    href: "/dashboard",
    icon: LayoutDashboard,
  },
  {
    titleBn: "ব্যক্তি তালিকা",
    href: "/people",
    icon: Users,
    requiredPermission: "people:view",
  },
  {
    titleBn: "সিএসভি ইম্পোর্ট",
    href: "/imports",
    icon: FileSpreadsheet,
    requiredPermission: "imports:manage",
  },
  {
    titleBn: "গ্রুপ ব্যবস্থাপনা",
    href: "/groups",
    icon: UsersRound,
    requiredPermission: "groups:view",
  },
  {
    titleBn: "সম্মিলিত রিপোর্ট",
    href: "/reports/combined",
    icon: FileText,
    requiredPermission: "reports:view",
  },
  {
    titleBn: "গ্রুপ রিপোর্ট",
    href: "/reports/groups",
    icon: Files,
    requiredPermission: "reports:view",
  },
  {
    titleBn: "প্রতিবেদন ইতিহাস",
    href: "/reports/history",
    icon: History,
    requiredPermission: "reports:view",
  },
];

const adminNavItems: NavItem[] = [
  {
    titleBn: "ব্যবহারকারী ব্যবস্থাপনা",
    href: "/users",
    icon: UserCog,
    requiredPermission: "users:manage",
  },
  {
    titleBn: "পদবি ক্যাটালগ",
    href: "/designations",
    icon: ShieldCheck,
    requiredPermission: "people:view",
  },
  {
    titleBn: "অডিট লগ",
    href: "/audit-logs",
    icon: History,
    requiredPermission: "audit:view",
  },
  {
    titleBn: "সিস্টেম সেটিংস",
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
  collapsed?: boolean;
  onToggleCollapse?: () => void;
}

export function AppSidebar({
  className,
  actorRole,
  mobileOpen = false,
  onCloseMobile,
  collapsed = false,
  onToggleCollapse,
}: AppSidebarProps) {
  const pathname = usePathname();

  // Close mobile drawer on route change
  useEffect(() => {
    if (mobileOpen && onCloseMobile) {
      onCloseMobile();
    }
  }, [pathname, mobileOpen, onCloseMobile]);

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

  const renderNavLinks = (items: NavItem[], isMobile = false) => {
    const isRail = collapsed && !isMobile;

    return (
      <nav className="space-y-1">
        {items.map((item) => {
          const isActive =
            pathname === item.href ||
            (item.href !== "/dashboard" && pathname.startsWith(item.href));
          const Icon = item.icon;

          const linkNode = (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "group relative flex items-center gap-3 rounded-md transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sidebar-ring select-none",
                isRail
                  ? "size-10 justify-center p-0 mx-auto"
                  : "px-3 py-2 text-sm font-medium",
                isActive
                  ? "bg-sidebar-accent font-semibold text-sidebar-accent-foreground"
                  : "text-sidebar-foreground/75 hover:bg-sidebar-accent/60 hover:text-sidebar-foreground"
              )}
              aria-current={isActive ? "page" : undefined}
            >
              {/* Active left indicator bar */}
              {isActive && (
                <span
                  aria-hidden="true"
                  className={cn(
                    "absolute left-0 top-1.5 bottom-1.5 w-1 rounded-r-sm bg-primary",
                    isRail && "left-0 top-2 bottom-2"
                  )}
                />
              )}

              <Icon
                className={cn(
                  "size-4 shrink-0 transition-colors",
                  isActive
                    ? "text-primary"
                    : "text-sidebar-foreground/60 group-hover:text-sidebar-foreground"
                )}
              />

              {!isRail && (
                <span className="flex-1 truncate tracking-normal">
                  {item.titleBn}
                </span>
              )}
            </Link>
          );

          if (isRail) {
            return (
              <Tooltip key={item.href}>
                <TooltipTrigger render={linkNode} />
                <TooltipContent side="right" sideOffset={12} className="font-medium">
                  {item.titleBn}
                </TooltipContent>
              </Tooltip>
            );
          }

          return linkNode;
        })}
      </nav>
    );
  };

  const desktopContent = (
    <div className="flex h-full flex-col justify-between">
      {/* Brand Header */}
      <div>
        <div
          className={cn(
            "flex h-16 shrink-0 items-center border-b border-sidebar-border transition-all duration-200",
            collapsed ? "justify-center px-2" : "px-4"
          )}
        >
          <Link
            href="/dashboard"
            className={cn(
              "flex items-center gap-2.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sidebar-ring rounded-md",
              collapsed && "justify-center"
            )}
            title="সিপিডিএস আনসার ডিভিশন"
          >
            <div className="flex size-8 shrink-0 items-center justify-center rounded-md bg-primary text-primary-foreground font-bold tracking-tight text-xs shadow-xs">
              সিপি
            </div>
            {!collapsed && (
              <div className="flex flex-col min-w-0">
                <div className="flex items-center gap-1.5 leading-none">
                  <span className="font-semibold text-xs tracking-tight text-foreground truncate">
                    আনসার ডিভিশন
                  </span>
                  <span className="text-[10px] font-mono text-muted-foreground">
                    CPDS
                  </span>
                </div>
                <span className="text-[11px] text-muted-foreground mt-1 truncate">
                  রেকর্ড ও রিপোর্টিং
                </span>
              </div>
            )}
          </Link>
        </div>

        {/* Navigation links */}
        <div className={cn("overflow-y-auto py-3", collapsed ? "px-2" : "px-3")}>
          <div className="space-y-5">
            <div>
              {!collapsed && (
                <div className="px-3 pb-1.5 text-[10px] font-semibold text-muted-foreground">
                  প্রধান মেনু
                </div>
              )}
              {renderNavLinks(visibleMainItems, false)}
            </div>

            {visibleAdminItems.length > 0 && (
              <div>
                {!collapsed && (
                  <div className="px-3 pb-1.5 text-[10px] font-semibold text-muted-foreground">
                    প্রশাসন ও অডিট
                  </div>
                )}
                {renderNavLinks(visibleAdminItems, false)}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Sidebar Footer */}
      {!collapsed && (
        <div className="p-3">
          <div className="flex items-center justify-between text-xs text-muted-foreground">
            <span className="truncate">
              {actorRole ? ROLE_LABELS_BN[actorRole] : "সিপিডিএস"}
            </span>
            <span className="font-mono text-[10px] text-muted-foreground/80">
              v১.০
            </span>
          </div>
        </div>
      )}
    </div>
  );

  const mobileContent = (
    <div className="flex h-full flex-col justify-between">
      <div>
        <div className="flex h-16 shrink-0 items-center justify-between border-b border-sidebar-border px-4">
          <div className="flex items-center gap-2.5">
            <div className="flex size-8 items-center justify-center rounded-md bg-primary text-primary-foreground font-bold text-xs shadow-xs">
              সিপি
            </div>
            <div className="flex flex-col">
              <span className="font-semibold text-sm tracking-tight text-foreground">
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
              aria-label="সাইডবার মেনু বন্ধ করুন"
            >
              <X className="size-4" />
            </Button>
          )}
        </div>

        <div className="overflow-y-auto px-3 py-4">
          <div className="space-y-5">
            <div>
              <div className="px-3 pb-1.5 text-[10px] font-semibold text-muted-foreground">
                প্রধান মেনু
              </div>
              {renderNavLinks(visibleMainItems, true)}
            </div>

            {visibleAdminItems.length > 0 && (
              <div>
                <div className="px-3 pb-1.5 text-[10px] font-semibold text-muted-foreground">
                  প্রশাসন ও অডিট
                </div>
                {renderNavLinks(visibleAdminItems, true)}
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="border-t border-sidebar-border p-4 text-xs text-muted-foreground">
        <div>
          {actorRole
            ? `ভূমিকা: ${ROLE_LABELS_BN[actorRole]}`
            : "সিপিডিএস সিস্টেম"}
        </div>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Sidebar */}
      <aside
        className={cn(
          "hidden md:flex h-screen flex-col border-r border-sidebar-border bg-sidebar text-sidebar-foreground shrink-0 transition-all duration-200 ease-in-out",
          collapsed ? "w-16" : "w-60",
          className
        )}
      >
        {desktopContent}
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
          className="p-0 w-72 max-w-[85vw] bg-sidebar text-sidebar-foreground border-sidebar-border"
        >
          <SheetHeader className="sr-only">
            <SheetTitle>মোবাইল সাইডবার নেভিগেশন</SheetTitle>
          </SheetHeader>
          {mobileContent}
        </SheetContent>
      </Sheet>
    </>
  );
}
