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
import { motion, useReducedMotion } from "motion/react";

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
  const shouldReduceMotion = useReducedMotion();

  const sidebarTransition = shouldReduceMotion
    ? { duration: 0 }
    : { duration: 0.28, ease: [0.16, 1, 0.3, 1] as const };

  const contentTransition = shouldReduceMotion
    ? { duration: 0 }
    : { duration: 0.18, ease: [0.16, 1, 0.3, 1] as const };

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
    return (
      <nav className="space-y-0.5">
        {items.map((item) => {
          const isActive = isItemActive(item.href);
          const Icon = item.icon;
          const title = locale === "en" ? item.titleEn : item.titleBn;

          const linkNode = (
            <Link
              href={item.href}
              className={cn(
                "group relative flex h-9 w-full items-center rounded-md select-none transition-colors duration-150 overflow-hidden",
                "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sidebar-ring",
                isActive
                  ? "bg-sidebar-accent font-medium text-sidebar-accent-foreground"
                  : "text-sidebar-foreground/75 hover:bg-sidebar-accent/60 hover:text-sidebar-foreground"
              )}
              aria-current={isActive ? "page" : undefined}
            >
              {/* Crisp 2px Institutional Emerald Left-Edge Active Indicator */}
              {isActive && (
                <span
                  aria-hidden="true"
                  className="absolute left-0 top-1.5 bottom-1.5 w-0.5 rounded-r-full bg-primary z-10"
                />
              )}

              {/* Fixed 40px Icon Slot */}
              <div className="size-9 w-10 shrink-0 flex items-center justify-center">
                <Icon
                  className={cn(
                    "size-4 shrink-0 stroke-[1.75] transition-colors",
                    isActive
                      ? "text-primary"
                      : "text-sidebar-foreground/55 group-hover:text-sidebar-foreground"
                  )}
                />
              </div>

              {/* Seamless Text Label with Fluid Opacity & Width */}
              {!isMobile ? (
                <motion.span
                  initial={false}
                  animate={{
                    opacity: collapsed ? 0 : 1,
                    width: collapsed ? 0 : "auto",
                  }}
                  transition={contentTransition}
                  className="flex-1 truncate tracking-normal overflow-hidden whitespace-nowrap text-sm font-medium pr-3"
                >
                  {title}
                </motion.span>
              ) : (
                <span className="flex-1 truncate tracking-normal text-sm font-medium pr-3">
                  {title}
                </span>
              )}
            </Link>
          );

          if (!isMobile) {
            return (
              <Tooltip key={item.href} disabled={!collapsed}>
                <TooltipTrigger render={linkNode} />
                <TooltipContent side="right" sideOffset={12} className="font-medium">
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
        {/* Sleek Header with Fixed Icon Slot and Fading Title */}
        <div className="flex h-14 shrink-0 items-center px-3 border-b border-sidebar-border overflow-hidden">
          <Link
            href="/dashboard"
            className="flex items-center h-9 rounded-md select-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sidebar-ring overflow-hidden"
            title="CPDS DEX — চন্দ্রপাড়া পাক দরবার শরীফ"
          >
            <div className="size-10 shrink-0 flex items-center justify-center">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/logo-64.png"
                alt="CPDS DEX লোগো"
                className="size-7 shrink-0 rounded-md outline-1 -outline-offset-1 outline-black/10 dark:outline-white/10 object-cover"
              />
            </div>

            <motion.div
              initial={false}
              animate={{
                opacity: collapsed ? 0 : 1,
                width: collapsed ? 0 : "auto",
              }}
              transition={contentTransition}
              className="flex flex-col min-w-0 overflow-hidden whitespace-nowrap pl-1.5 pr-2"
            >
              <div className="flex items-center gap-1.5 leading-none">
                <span className="font-semibold text-sm text-foreground truncate">
                  CPDS DEX
                </span>
              </div>
              <span className="text-[11px] text-muted-foreground mt-0.5 truncate leading-normal">
                {locale === "en" ? "Chandrapara Pak Darbar Sharif" : "চন্দ্রপাড়া পাক দরবার শরীফ"}
              </span>
            </motion.div>
          </Link>
        </div>

        {/* Navigation List - Constant px-3 Padding */}
        <div className="overflow-y-auto px-3 py-3">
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

      {/* Version Footer with Smooth Height & Opacity Collapse */}
      <motion.div
        initial={false}
        animate={{
          opacity: collapsed ? 0 : 1,
          height: collapsed ? 0 : 44,
        }}
        transition={contentTransition}
        className="overflow-hidden border-t border-sidebar-border/50 px-4 flex items-center shrink-0"
      >
        <div className="text-xs text-muted-foreground truncate whitespace-nowrap">
          {locale === "en" ? `Version ${APP_VERSION}` : `সংস্করণ ${APP_VERSION}`}
        </div>
      </motion.div>
    </div>
  );

  const mobileContent = (
    <div className="flex h-full flex-col justify-between">
      <div>
        <div className="flex h-14 shrink-0 items-center justify-between border-b border-sidebar-border px-4">
          <div className="flex items-center gap-2.5">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/logo-64.png"
              alt="CPDS DEX লোগো"
              className="size-7 shrink-0 rounded-md outline-1 -outline-offset-1 outline-black/10 dark:outline-white/10 object-cover"
            />
            <div className="flex flex-col">
              <span className="font-semibold text-sm text-foreground">
                CPDS DEX
              </span>
              <span className="text-[11px] text-muted-foreground leading-normal">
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
      <motion.aside
        initial={false}
        animate={{
          width: collapsed ? 64 : 240,
        }}
        transition={sidebarTransition}
        className={cn(
          "hidden md:flex h-screen flex-col border-r border-sidebar-border bg-sidebar text-sidebar-foreground shrink-0 overflow-hidden",
          className
        )}
      >
        {desktopContent}
      </motion.aside>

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
