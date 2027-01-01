"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { AnimatePresence } from "motion/react";
import {
  SlidingPill,
  useSlidingIndicator,
} from "@/components/ui/sliding-highlight";
import { SPRING_GLIDE, SPRING_HOVER } from "@/lib/motion";

import { cn } from "@/lib/utils";
import { APP_VERSION } from "@/lib/app-version";
import {
  hasPermission,
  type Permission,
  type Role,
} from "@/domain/authorization";
import {
  HomeIcon,
  MembersIcon,
  GroupsIcon,
  FileTextIcon,
  ShieldAlertIcon,
  SettingsIcon,
  PowerIcon,
  CloseIcon,
} from "@/lib/icons";
import { useIssues } from "@/features/issues/components/issues-provider";
import { enToBnDigits } from "@/domain/reports/badge-type-mapper";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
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
  icon: typeof HomeIcon;
  requiredPermission?: Permission;
}

const mainNavItems: NavItem[] = [
  {
    titleBn: "হোম",
    titleEn: "Home",
    href: "/dashboard",
    icon: HomeIcon,
  },
  {
    titleBn: "আনসার",
    titleEn: "Ansar",
    href: "/people",
    icon: MembersIcon,
    requiredPermission: "people:view",
  },
  {
    titleBn: "গ্রুপ",
    titleEn: "Groups",
    href: "/groups",
    icon: GroupsIcon,
    requiredPermission: "groups:view",
  },
  {
    titleBn: "রিপোর্ট",
    titleEn: "Reports",
    href: "/reports",
    icon: FileTextIcon,
    requiredPermission: "reports:view",
  },
  {
    titleBn: "সমস্যা কেন্দ্র",
    titleEn: "Issues",
    href: "/issues",
    icon: ShieldAlertIcon,
    requiredPermission: "reports:view",
  },
];

const adminNavItems: NavItem[] = [
  {
    titleBn: "সেটিংস ও প্রশাসন",
    titleEn: "Settings & Admin",
    href: "/settings",
    icon: SettingsIcon,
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
  const { summary: issuesSummary } = useIssues();
  const urgentIssueCount = issuesSummary?.urgentCount ?? 0;
  const hasCriticalErrors = (issuesSummary?.errorCount ?? 0) > 0;
  const [isDesktop, setIsDesktop] = useState(false);
  const [quitDialogOpen, setQuitDialogOpen] = useState(false);
  const [isQuitting, setIsQuitting] = useState(false);

  useEffect(() => {
    setIsDesktop(Boolean(window.cpdsDesktop?.isElectron));
  }, []);

  const handleConfirmQuit = async () => {
    if (!window.cpdsDesktop || isQuitting) return;
    setIsQuitting(true);
    try {
      await window.cpdsDesktop.quitApp();
    } catch {
      setIsQuitting(false);
    }
  };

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

  const allVisibleItems = [...visibleMainItems, ...visibleAdminItems];
  const activeNavHref =
    allVisibleItems.find((item) => isItemActive(item.href))?.href ?? null;

  const {
    setContainer: setDesktopNavContainer,
    activeKey: desktopActiveKey,
    settledActiveKey: desktopSettledKey,
    activeRect: desktopActiveRect,
    hoverRect: desktopHoverRect,
    hasPositionedActive: desktopActiveReady,
    hasPositionedHover: desktopHoverReady,
    clearHover: clearDesktopHover,
    getItemProps: getDesktopItemProps,
  } = useSlidingIndicator<string>(activeNavHref, [
    collapsed,
    locale,
    allVisibleItems.length,
  ]);
  const {
    setContainer: setMobileNavContainer,
    activeKey: mobileActiveKey,
    settledActiveKey: mobileSettledKey,
    activeRect: mobileActiveRect,
    hoverRect: mobileHoverRect,
    hasPositionedActive: mobileActiveReady,
    hasPositionedHover: mobileHoverReady,
    clearHover: clearMobileHover,
    getItemProps: getMobileItemProps,
  } = useSlidingIndicator<string>(activeNavHref, [
    mobileOpen,
    locale,
    allVisibleItems.length,
  ]);

  const renderNavLinks = (items: NavItem[], isMobile = false) => {
    const isRail = !isMobile && collapsed;
    const currentActiveKey = isMobile ? mobileActiveKey : desktopActiveKey;
    const currentSettledKey = isMobile ? mobileSettledKey : desktopSettledKey;
    const getItemProps = isMobile ? getMobileItemProps : getDesktopItemProps;

    return (
      <nav className="space-y-1">
        {items.map((item) => {
          const isActive = currentActiveKey === item.href;
          const isIconFilled = currentSettledKey === item.href;
          const Icon = item.icon;
          const title = locale === "en" ? item.titleEn : item.titleBn;
          const isIssuesItem = item.href === "/issues";
          const showIssueBadge = isIssuesItem && urgentIssueCount > 0;
          const formattedIssueCount =
            locale === "en"
              ? String(urgentIssueCount)
              : enToBnDigits(urgentIssueCount);
          const itemProps = getItemProps(item.href);

          const linkNode = (
            <Link
              href={item.href}
              {...itemProps}
              className={cn(
                "group relative z-10 flex h-8.5 w-full items-center rounded-md select-none transition-colors overflow-hidden",
                "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sidebar-ring",
                isActive
                  ? "font-semibold text-primary duration-150 delay-80"
                  : "text-sidebar-foreground/80 hover:text-sidebar-foreground duration-150 delay-0"
              )}
              aria-current={isActive ? "page" : undefined}
            >
              {/* Fixed 44px Icon Column */}
              <div className="relative z-10 h-8.5 w-11 shrink-0 flex items-center justify-center">
                <Icon
                  filled={isIconFilled}
                  className={cn(
                    "size-4 shrink-0 stroke-[1.75] transition-colors",
                    isActive
                      ? "text-primary duration-150 delay-80"
                      : "text-sidebar-foreground/65 group-hover:text-sidebar-foreground duration-150 delay-0"
                  )}
                />
                {showIssueBadge && isRail && (
                  <span
                    aria-hidden="true"
                    className={cn(
                      "absolute top-1.5 right-2 size-2 rounded-full ring-2 ring-sidebar",
                      hasCriticalErrors
                        ? "bg-destructive"
                        : "bg-[var(--status-warning)]"
                    )}
                  />
                )}
              </div>

              <span
                aria-hidden={isRail || undefined}
                className={cn(
                  "relative z-10 flex-1 truncate text-[13.5px] font-medium pr-2 transition-[opacity,translate,color] duration-250 ease-(--ease-macos)",
                  isRail
                    ? "opacity-0 -translate-x-1 pointer-events-none"
                    : "opacity-100 translate-x-0"
                )}
              >
                {title}
              </span>

              {showIssueBadge && !isRail && (
                <span
                  aria-label={
                    locale === "en"
                      ? `${urgentIssueCount} issues`
                      : `${formattedIssueCount}টি সমস্যা`
                  }
                  className={cn(
                    "relative z-10 mr-2.5 inline-flex h-5 min-w-5 items-center justify-center rounded-sm px-1.5 font-mono text-[11px] font-semibold tabular-nums",
                    hasCriticalErrors
                      ? "bg-destructive/15 text-destructive"
                      : "bg-[var(--status-warning-bg)] text-[var(--status-warning)] border border-[var(--status-warning-border)]"
                  )}
                >
                  {formattedIssueCount}
                </span>
              )}
            </Link>
          );

          if (!isMobile) {
            return (
              <Tooltip key={item.href} disabled={!collapsed}>
                <TooltipTrigger render={linkNode} />
                <TooltipContent side="right" sideOffset={10} className="font-medium">
                  {showIssueBadge
                    ? `${title} (${formattedIssueCount})`
                    : title}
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

            <div
              aria-hidden={collapsed || undefined}
              className={cn(
                "flex flex-col min-w-0 overflow-hidden pr-2 transition-[opacity,translate] duration-250 ease-(--ease-macos)",
                collapsed
                  ? "opacity-0 -translate-x-1 pointer-events-none"
                  : "opacity-100 translate-x-0"
              )}
            >
              <span className="font-semibold text-[13.5px] text-foreground truncate leading-tight">
                CPDS DEX
              </span>
              <span className="text-xs text-muted-foreground truncate leading-snug">
                {locale === "en"
                  ? "Chandrapara Pak Darbar"
                  : "চন্দ্রপাড়া পাক দরবার শরীফ"}
              </span>
            </div>
          </Link>
        </div>

        {/* Navigation Items */}
        <div className="overflow-y-auto overflow-x-hidden px-2.5 py-2">
          <div
            ref={setDesktopNavContainer}
            className="relative space-y-3"
            onPointerLeave={clearDesktopHover}
          >
            {/* Subtle gliding hover pill */}
            <AnimatePresence>
              {desktopHoverRect && (
                <SlidingPill
                  rect={desktopHoverRect}
                  ready={desktopHoverReady}
                  transition={SPRING_HOVER}
                  className="rounded-md bg-sidebar-accent/70"
                />
              )}
            </AnimatePresence>

            {/* Single persistent solid Heritage Pine active pill */}
            <SlidingPill
              rect={desktopActiveRect}
              ready={desktopActiveReady}
              transition={SPRING_GLIDE}
              className="rounded-md bg-primary/15"
            />

            <div className="relative z-10">{renderNavLinks(visibleMainItems, false)}</div>

            {visibleAdminItems.length > 0 && (
              <div className="relative z-10 pt-2.5 border-t border-sidebar-border/80">
                {renderNavLinks(visibleAdminItems, false)}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Quiet Version Stamp & Desktop Quit */}
      {!collapsed ? (
        <div className="h-10 px-3 flex items-center justify-between gap-2 shrink-0 border-t border-sidebar-border/60">
          <div className="text-[11px] text-muted-foreground font-mono tabular-nums truncate">
            {locale === "en" ? `v${APP_VERSION}` : `সংস্করণ ${APP_VERSION}`}
          </div>
          {isDesktop && (
            <Button
              type="button"
              variant="ghost"
              size="xs"
              onClick={() => setQuitDialogOpen(true)}
              aria-label={
                locale === "en" ? "Quit application" : "অ্যাপ বন্ধ করুন"
              }
              className="gap-1.5 text-muted-foreground hover:text-destructive hover:bg-destructive/10 shrink-0"
            >
              <PowerIcon className="size-3.5" aria-hidden="true" />
              <span>{locale === "en" ? "Quit" : "বন্ধ করুন"}</span>
            </Button>
          )}
        </div>
      ) : (
        isDesktop && (
          <div className="h-10 flex items-center justify-center shrink-0 border-t border-sidebar-border/60">
            <Tooltip>
              <TooltipTrigger
                render={
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-sm"
                    onClick={() => setQuitDialogOpen(true)}
                    aria-label={
                      locale === "en" ? "Quit application" : "অ্যাপ বন্ধ করুন"
                    }
                    className="text-muted-foreground hover:text-destructive hover:bg-destructive/10"
                  >
                    <PowerIcon className="size-4" aria-hidden="true" />
                  </Button>
                }
              />
              <TooltipContent side="right">
                {locale === "en" ? "Quit application" : "অ্যাপ বন্ধ করুন"}
              </TooltipContent>
            </Tooltip>
          </div>
        )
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
              <CloseIcon className="size-4" />
            </Button>
          )}
        </div>

        <div className="overflow-y-auto overflow-x-hidden px-3 py-3">
          <div
            ref={setMobileNavContainer}
            className="relative space-y-3"
            onPointerLeave={clearMobileHover}
          >
            <AnimatePresence>
              {mobileHoverRect && (
                <SlidingPill
                  rect={mobileHoverRect}
                  ready={mobileHoverReady}
                  transition={SPRING_HOVER}
                  className="rounded-md bg-sidebar-accent/70"
                />
              )}
            </AnimatePresence>

            <SlidingPill
              rect={mobileActiveRect}
              ready={mobileActiveReady}
              transition={SPRING_GLIDE}
              className="rounded-md bg-primary/15"
            />

            <div className="relative z-10">{renderNavLinks(visibleMainItems, true)}</div>

            {visibleAdminItems.length > 0 && (
              <div className="relative z-10 pt-2.5 border-t border-sidebar-border">
                {renderNavLinks(visibleAdminItems, true)}
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="border-t border-sidebar-border px-4 py-3 flex items-center justify-between gap-2">
        <span className="text-xs text-muted-foreground font-mono tabular-nums">
          {locale === "en" ? `v${APP_VERSION}` : `সংস্করণ ${APP_VERSION}`}
        </span>
        {isDesktop && (
          <Button
            type="button"
            variant="ghost"
            size="xs"
            onClick={() => {
              onCloseMobile?.();
              setQuitDialogOpen(true);
            }}
            aria-label={
              locale === "en" ? "Quit application" : "অ্যাপ বন্ধ করুন"
            }
            className="gap-1.5 text-muted-foreground hover:text-destructive hover:bg-destructive/10 shrink-0"
          >
            <PowerIcon className="size-3.5" aria-hidden="true" />
            <span>{locale === "en" ? "Quit" : "বন্ধ করুন"}</span>
          </Button>
        )}
      </div>
    </div>
  );

  return (
    <>
      <aside
        className={cn(
          "hidden md:flex h-dvh flex-col bg-sidebar text-sidebar-foreground shrink-0 overflow-hidden transition-[width] duration-250 ease-(--ease-macos)",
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

      <AlertDialog
        open={quitDialogOpen}
        onOpenChange={(open) => {
          if (!isQuitting) setQuitDialogOpen(open);
        }}
      >
        <AlertDialogContent size="sm">
          <AlertDialogHeader>
            <AlertDialogTitle>
              {locale === "en" ? "Quit CPDS DEX?" : "অ্যাপ বন্ধ করবেন?"}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {locale === "en"
                ? "An automatic safety backup will be saved and the database will close safely before exiting."
                : "অ্যাপ বন্ধ হওয়ার আগে একটি স্বয়ংক্রিয় নিরাপত্তা ব্যাকআপ সংরক্ষণ করে ডাটাবেজ নিরাপদভাবে বন্ধ করা হবে।"}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isQuitting}>
              {locale === "en" ? "Cancel" : "বাতিল"}
            </AlertDialogCancel>
            <AlertDialogAction
              disabled={isQuitting}
              onClick={(event) => {
                event.preventDefault();
                void handleConfirmQuit();
              }}
            >
              {isQuitting
                ? locale === "en"
                  ? "Closing…"
                  : "বন্ধ হচ্ছে…"
                : locale === "en"
                  ? "Quit app"
                  : "বন্ধ করুন"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
