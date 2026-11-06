"use client";

import { useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  Users,
  UsersRound,
  FileText,
  ShieldCheck,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { APP_VERSION } from "@/lib/app-version";
import {
  hasPermission,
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
import { useI18n } from "@/lib/i18n";

interface NavItem {
  titleBn: string;
  titleEn: string;
  href: string;
  icon: typeof LayoutDashboard;
  requiredPermission?: Permission;
}

const mainNavItems: NavItem[] = [
  {
    titleBn: "হোম",
    titleEn: "Home",
    href: "/dashboard",
    icon: LayoutDashboard,
  },
  {
    titleBn: "আনসার",
    titleEn: "Personnel",
    href: "/people",
    icon: Users,
    requiredPermission: "people:view",
  },
  {
    titleBn: "গ্রুপ",
    titleEn: "Groups",
    href: "/groups",
    icon: UsersRound,
    requiredPermission: "groups:view",
  },
  {
    titleBn: "রিপোর্ট",
    titleEn: "Reports",
    href: "/reports",
    icon: FileText,
    requiredPermission: "reports:view",
  },
];

const adminNavItems: NavItem[] = [
  {
    titleBn: "সেটিংস ও প্রশাসন",
    titleEn: "Settings & Admin",
    href: "/settings",
    icon: ShieldCheck,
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
}: AppSidebarProps) {
  const pathname = usePathname();
  const { locale } = useI18n();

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

  const isItemActive = (itemHref: string) => {
    if (itemHref === "/dashboard") {
      return pathname === "/dashboard";
    }
    if (itemHref === "/settings") {
      return (
        pathname.startsWith("/admin") ||
        pathname.startsWith("/settings") ||
        pathname.startsWith("/designations") ||
        pathname.startsWith("/imports")
      );
    }
    return pathname.startsWith(itemHref);
  };

  const renderNavLinks = (items: NavItem[], isMobile = false) => {
    const isRail = collapsed && !isMobile;

    return (
      <nav className="space-y-1">
        {items.map((item) => {
          const isActive = isItemActive(item.href);
          const Icon = item.icon;
          const title = locale === "en" ? item.titleEn : item.titleBn;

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
                  {title}
                </span>
              )}
            </Link>
          );

          if (isRail) {
            return (
              <Tooltip key={item.href}>
                <TooltipTrigger render={linkNode} />
                <TooltipContent side="right" sideOffset={12} className="font-medium">
                  {title}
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
            title="CPDS DEX — চন্দ্রপাড়া পাক দরবার শরীফ"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/logo-64.png"
              alt="CPDS DEX লোগো"
              className="size-8 shrink-0 rounded-md border border-border/80 object-cover"
            />
            {!collapsed && (
              <div className="flex flex-col min-w-0">
                <div className="flex items-center gap-1.5 leading-none">
                  <span className="font-bold text-sm tracking-tight text-foreground truncate">
                    CPDS DEX
                  </span>
                </div>
                <span className="text-[11px] text-muted-foreground mt-1 truncate leading-[1.55]">
                  {locale === "en" ? "Chandrapara Pak Darbar Sharif" : "চন্দ্রপাড়া পাক দরবার শরীফ"}
                </span>
              </div>
            )}
          </Link>
        </div>

        <div className={cn("overflow-y-auto py-3", collapsed ? "px-2" : "px-3")}>
          <div className="space-y-4">
            <div>{renderNavLinks(visibleMainItems, false)}</div>

            {visibleAdminItems.length > 0 && (
              <div className="pt-2 border-t border-sidebar-border">
                {renderNavLinks(visibleAdminItems, false)}
              </div>
            )}
          </div>
        </div>
      </div>

      {!collapsed && (
        <div className="p-3 border-t border-sidebar-border/50">
          <div className="flex items-center justify-between text-xs text-muted-foreground">
            <span className="truncate">{locale === "en" ? `Version ${APP_VERSION}` : `সংস্করণ ${APP_VERSION}`}</span>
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
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/logo-64.png"
              alt="CPDS DEX লোগো"
              className="size-8 shrink-0 rounded-md border border-border/80 object-cover"
            />
            <div className="flex flex-col">
              <span className="font-bold text-sm tracking-tight text-foreground">
                CPDS DEX
              </span>
              <span className="text-[11px] text-muted-foreground leading-[1.55]">
                চন্দ্রপাড়া পাক দরবার শরীফ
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
          <div className="space-y-4">
            <div>{renderNavLinks(visibleMainItems, true)}</div>

            {visibleAdminItems.length > 0 && (
              <div className="pt-2 border-t border-sidebar-border">
                {renderNavLinks(visibleAdminItems, true)}
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="border-t border-sidebar-border p-4 text-xs text-muted-foreground">
        <div>{locale === "en" ? `Version ${APP_VERSION}` : `সংস্করণ ${APP_VERSION}`}</div>
      </div>
    </div>
  );

  return (
    <>
      <aside
        className={cn(
          "hidden md:flex h-screen flex-col border-r border-sidebar-border bg-sidebar text-sidebar-foreground shrink-0 transition-all duration-200 ease-in-out",
          collapsed ? "w-16" : "w-60",
          className
        )}
      >
        {desktopContent}
      </aside>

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
