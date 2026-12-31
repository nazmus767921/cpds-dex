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
    const isRail = !isMobile && collapsed;

    return (
      <nav className="space-y-1">
        {items.map((item) => {
          const isActive = isItemActive(item.href);
          const Icon = item.icon;
          const title = locale === "en" ? item.titleEn : item.titleBn;

          const linkNode = (
            <Link
              href={item.href}
              className={cn(
                "group relative flex h-8.5 w-full items-center rounded-md select-none transition-colors duration-150 overflow-hidden",
                "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sidebar-ring",
                isActive
                  ? "bg-sidebar-accent font-medium text-sidebar-accent-foreground"
                  : "text-sidebar-foreground/75 hover:bg-sidebar-accent/55 hover:text-sidebar-foreground"
              )}
              aria-current={isActive ? "page" : undefined}
            >
              {/* Crisp 2px Heritage Pine Left-Edge Active Indicator */}
              {isActive && (
                <span
                  aria-hidden="true"
                  className="absolute left-0 top-1.5 bottom-1.5 w-0.5 rounded-r-full bg-primary z-10"
                />
              )}

              {/* Fixed 44px Icon Column */}
              <div className="h-8.5 w-11 shrink-0 flex items-center justify-center">
                <Icon
                  className={cn(
                    "size-4 shrink-0 stroke-[1.75] transition-colors",
                    isActive
                      ? "text-primary"
                      : "text-sidebar-foreground/60 group-hover:text-sidebar-foreground"
                  )}
                />
              </div>

              {!isRail && (
                <span className="flex-1 truncate text-[13.5px] font-medium pr-3">
                  {title}
                </span>
              )}
            </Link>
          );

          if (!isMobile) {
            return (
              <Tooltip key={item.href} disabled={!collapsed}>
                <TooltipTrigger render={linkNode} />
                <TooltipContent side="right" sideOffset={10} className="font-medium">
                  {title}
                </TooltipContent>
              </Tooltip>
            );
          }

          return <div key={item.href}>{linkNode}</div>;
        })}
      </nav>
    );
  };

  const desktopContent = (
    <div className="flex h-full flex-col justify-between overflow-hidden">
      <div className="flex flex-col min-w-0">
        {/* Brand Identity Header aligned flush with AppHeader (h-12 = 48px) */}
        <div className="flex h-12 shrink-0 items-center px-2.5 overflow-hidden window-drag-region">
          <Link
            href="/dashboard"
            className="flex items-center h-9 w-full rounded-md select-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sidebar-ring overflow-hidden window-no-drag"
            title="CPDS DEX — চন্দ্রপাড়া পাক দরবার শরীফ"
          >
            <div className="w-11 shrink-0 flex items-center justify-center">
              <div className="size-7 shrink-0 rounded-md border border-border bg-card p-0.5 flex items-center justify-center overflow-hidden">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="/logo-64.png"
                  alt="CPDS DEX লোগো"
                  className="size-full rounded-[4px] object-cover"
                />
              </div>
            </div>

            {!collapsed && (
              <div className="flex flex-col min-w-0 overflow-hidden pr-2">
                <span className="font-semibold text-[13.5px] text-foreground truncate leading-tight">
                  CPDS DEX
                </span>
                <span className="text-xs text-muted-foreground truncate leading-snug">
                  {locale === "en"
                    ? "Chandrapara Pak Darbar"
                    : "চন্দ্রপাড়া পাক দরবার শরীফ"}
                </span>
              </div>
            )}
          </Link>
        </div>

        {/* Navigation Items */}
        <div className="overflow-y-auto px-2.5 py-2">
          <div className="space-y-3">
            <div>{renderNavLinks(visibleMainItems, false)}</div>

            {visibleAdminItems.length > 0 && (
              <div className="pt-2.5 border-t border-sidebar-border/80">
                {renderNavLinks(visibleAdminItems, false)}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Quiet Version Stamp */}
      {!collapsed && (
        <div className="h-9 px-3.5 flex items-center shrink-0 border-t border-sidebar-border/60">
          <div className="text-[11px] text-muted-foreground font-mono tabular-nums truncate">
            {locale === "en" ? `v${APP_VERSION}` : `সংস্করণ ${APP_VERSION}`}
          </div>
        </div>
      )}
    </div>
  );

  const mobileContent = (
    <div className="flex h-full flex-col justify-between">
      <div>
        <div className="flex h-12 shrink-0 items-center justify-between border-b border-sidebar-border px-3.5">
          <div className="flex items-center gap-2.5">
            <div className="size-7 shrink-0 rounded-md border border-border bg-card p-0.5 flex items-center justify-center overflow-hidden">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/logo-64.png"
                alt="CPDS DEX লোগো"
                className="size-full rounded-[4px] object-cover"
              />
            </div>
            <div className="flex flex-col">
              <span className="font-semibold text-sm text-foreground leading-tight">
                CPDS DEX
              </span>
              <span className="text-xs text-muted-foreground leading-snug">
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

        <div className="overflow-y-auto px-3 py-3">
          <div className="space-y-3">
            <div>{renderNavLinks(visibleMainItems, true)}</div>

            {visibleAdminItems.length > 0 && (
              <div className="pt-2.5 border-t border-sidebar-border">
                {renderNavLinks(visibleAdminItems, true)}
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="border-t border-sidebar-border px-4 py-3 text-xs text-muted-foreground font-mono tabular-nums">
        {locale === "en" ? `v${APP_VERSION}` : `সংস্করণ ${APP_VERSION}`}
      </div>
    </div>
  );

  return (
    <>
      <aside
        className={cn(
          "hidden md:flex h-dvh flex-col bg-sidebar text-sidebar-foreground shrink-0 overflow-hidden",
          collapsed ? "w-16" : "w-56",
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
