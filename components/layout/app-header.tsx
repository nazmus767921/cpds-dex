"use client";

import { useEffect, useState, useSyncExternalStore, useMemo } from "react";
import { usePathname } from "next/navigation";
import Link from "next/link";

import { useTheme } from "next-themes";
import { Button } from "@/components/ui/button";
import { MorphIcon } from "@/components/ui/morph-icon";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  MoonIcon,
  SunIcon,
  MenuIcon,
  SidebarCloseIcon,
  SidebarOpenIcon,
  AddIcon,
  UserAddIcon,
  GroupsIcon,
  SpreadsheetIcon,
  ChevronDownIcon,
  WarningIcon,
  CheckCircleIcon,
  ErrorCircleIcon,
  SearchIcon,
  KeyboardIcon,
} from "@/lib/icons";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { type Role, hasPermission } from "@/domain/authorization";
import { useBreadcrumb } from "./breadcrumb-context";
import { CommandPalette } from "./command-palette";
import { KeyboardShortcutsDialog } from "./keyboard-shortcuts-dialog";
import { LanguageSwitcher } from "@/components/language-switcher";
import { useI18n } from "@/lib/i18n";
import { useIssues } from "@/features/issues/components/issues-provider";
import { enToBnDigits } from "@/domain/reports/badge-type-mapper";
import { cn } from "@/lib/utils";

const isIdLike = (segment: string) => {
  return (
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(segment) ||
    /^[0-9a-fA-F-]{16,}$/.test(segment) ||
    /^[a-z0-9_-]{20,}$/i.test(segment)
  );
};

const subscribe = () => () => {};

export interface HeaderActorInfo {
  id: string;
  name: string;
  email: string;
  role: Role;
}

export interface AppHeaderProps {
  actor?: HeaderActorInfo | null;
  onToggleMobileNav?: () => void;
  mobileNavOpen?: boolean;
  collapsed?: boolean;
  onToggleCollapse?: () => void;
}

const ROUTE_LABELS_BN: Record<string, string> = {
  dashboard: "হোম",
  people: "আনসার",
  groups: "গ্রুপ",
  reports: "রিপোর্ট",
  issues: "সমস্যা কেন্দ্র",
  combined: "সম্মিলিত রিপোর্ট",
  history: "আগের রিপোর্ট",
  imports: "ইম্পোর্ট হিস্টরি",
  new: "নতুন",
  admin: "প্রশাসন",
  settings: "সিস্টেম সেটিংস",
  designations: "পদবি ক্যাটালগ",
};

const ROUTE_LABELS_EN: Record<string, string> = {
  dashboard: "Home",
  people: "Ansar",
  groups: "Groups",
  reports: "Reports",
  issues: "Issues",
  combined: "Combined Report",
  history: "History",
  imports: "Imports",
  new: "New",
  admin: "Admin",
  settings: "Settings",
  designations: "Designations",
};

export function AppHeader({
  actor,
  onToggleMobileNav,
  mobileNavOpen = false,
  collapsed = false,
  onToggleCollapse,
}: AppHeaderProps) {
  const pathname = usePathname();
  const { titles } = useBreadcrumb();
  const { resolvedTheme, setTheme } = useTheme();
  const isDark = resolvedTheme === "dark";
  const { locale, t } = useI18n();
  const { summary: issuesSummary, openQuickFix } = useIssues();
  const canViewIssues =
    Boolean(actor?.role) && hasPermission(actor!.role, "reports:view");
  const urgentIssuesCount = issuesSummary?.urgentCount ?? 0;
  const infoIssuesCount = issuesSummary?.infoCount ?? 0;
  const hasIssueErrors = (issuesSummary?.errorCount ?? 0) > 0;
  const hasOptionalHygiene = urgentIssuesCount === 0 && infoIssuesCount > 0;
  const formattedIssuesCount =
    locale === "en"
      ? String(urgentIssuesCount)
      : enToBnDigits(urgentIssuesCount);
  const formattedInfoCount =
    locale === "en" ? String(infoIssuesCount) : enToBnDigits(infoIssuesCount);
  const [dbStatus, setDbStatus] = useState<
    "checking" | "connected" | "disconnected"
  >("checking");
  const [commandPaletteOpen, setCommandPaletteOpen] = useState(false);
  const [shortcutsOpen, setShortcutsOpen] = useState(false);

  useEffect(() => {
    function handleShortcutKeyDown(e: KeyboardEvent) {
      const target = e.target as HTMLElement | null;
      const isEditable =
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.tagName === "SELECT" ||
          target.isContentEditable);

      if (
        (e.ctrlKey || e.metaKey) &&
        !e.altKey &&
        !e.shiftKey &&
        e.key.toLowerCase() === "d"
      ) {
        if (isEditable) return;
        e.preventDefault();
        setTheme(resolvedTheme === "dark" ? "light" : "dark");
        return;
      }

      if (e.key !== "?" || e.ctrlKey || e.metaKey || e.altKey) return;
      if (isEditable) return;
      e.preventDefault();
      setShortcutsOpen((prev) => !prev);
    }
    window.addEventListener("keydown", handleShortcutKeyDown);
    return () => window.removeEventListener("keydown", handleShortcutKeyDown);
  }, [resolvedTheme, setTheme]);
  const mounted = useSyncExternalStore(
    subscribe,
    () => true,
    () => false
  );

  const routeLabels = locale === "en" ? ROUTE_LABELS_EN : ROUTE_LABELS_BN;
  const homeLabel = routeLabels.dashboard || (locale === "en" ? "Home" : "হোম");

  useEffect(() => {
    let active = true;
    async function checkHealth() {
      try {
        const res = await fetch("/api/health");
        const data = await res.json();
        if (active) {
          if (data.services?.database?.status === "connected") {
            setDbStatus("connected");
          } else {
            setDbStatus("disconnected");
          }
        }
      } catch {
        if (active) {
          setDbStatus("disconnected");
        }
      }
    }
    checkHealth();
    return () => {
      active = false;
    };
  }, []);

  const breadcrumbs = useMemo(() => {
    const segments = pathname.split("/").filter(Boolean);
    const effectiveSegments =
      segments[0] === "dashboard" ? segments.slice(1) : segments;
    const crumbs: { href: string; label: string; isLast: boolean }[] = [];

    let currentHref = segments[0] === "dashboard" ? "/dashboard" : "";
    for (let i = 0; i < effectiveSegments.length; i++) {
      const seg = effectiveSegments[i];
      currentHref += `/${seg}`;
      const isLast = i === effectiveSegments.length - 1;
      const customTitle = titles[seg] || titles[currentHref];
      const label =
        customTitle ||
        routeLabels[seg] ||
        (isIdLike(seg)
          ? locale === "en"
            ? "Details"
            : "বিস্তারিত"
          : decodeURIComponent(seg));
      crumbs.push({ href: currentHref, label, isLast });
    }
    return crumbs;
  }, [pathname, titles, routeLabels, locale]);

  const canCreateContent =
    actor?.role &&
    (hasPermission(actor.role, "people:create") ||
      hasPermission(actor.role, "groups:create") ||
      hasPermission(actor.role, "imports:manage"));

  return (
    <>
      {/* Slim Command Top Frame (h-12 = 48px) sharing --sidebar ground */}
      <header className="flex h-12 shrink-0 items-center justify-between bg-sidebar px-3 sm:px-3.5 md:pr-4 select-none window-drag-region">
        <div className="flex items-center gap-2 sm:gap-3 min-w-0 window-no-drag">
          {onToggleMobileNav && (
            <Button
              variant="ghost"
              size="icon-sm"
              onClick={onToggleMobileNav}
              aria-expanded={mobileNavOpen}
              aria-label={
                mobileNavOpen
                  ? "নেভিগেশন মেনু বন্ধ করুন"
                  : "নেভিগেশন মেনু খুলুন"
              }
              className="md:hidden text-foreground"
            >
              <MenuIcon className="size-4" />
            </Button>
          )}

          {onToggleCollapse && (
            <Tooltip>
              <TooltipTrigger
                render={
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    onClick={onToggleCollapse}
                    aria-label="সাইডবার টগল করুন"
                    className="hidden md:inline-flex text-muted-foreground hover:text-foreground hover:bg-sidebar-accent/70"
                  >
                    <MorphIcon iconKey={collapsed ? "open" : "close"}>
                      {collapsed ? (
                        <SidebarOpenIcon className="size-4" />
                      ) : (
                        <SidebarCloseIcon className="size-4" />
                      )}
                    </MorphIcon>
                  </Button>
                }
              />
              <TooltipContent side="bottom">
                সাইডবার {collapsed ? "প্রসারিত" : "সংকোচন"} করুন (Ctrl+B)
              </TooltipContent>
            </Tooltip>
          )}

          <div
            className="hidden md:block h-4 w-px bg-sidebar-border"
            aria-hidden="true"
          />

          <Breadcrumb className="truncate">
            <BreadcrumbList className="text-[13px]">
              <BreadcrumbItem>
                {breadcrumbs.length === 0 ? (
                  <BreadcrumbPage className="font-semibold text-foreground truncate max-w-[160px] sm:max-w-none">
                    {homeLabel}
                  </BreadcrumbPage>
                ) : (
                  <BreadcrumbLink
                    render={
                      <Link
                        href="/dashboard"
                        className="text-muted-foreground hover:text-foreground transition-colors"
                      >
                        {homeLabel}
                      </Link>
                    }
                  />
                )}
              </BreadcrumbItem>

              {breadcrumbs.map((crumb) => (
                <span
                  key={crumb.href}
                  className="inline-flex items-center gap-1.5 sm:gap-2"
                >
                  <BreadcrumbSeparator />
                  <BreadcrumbItem>
                    {crumb.isLast ? (
                      <BreadcrumbPage className="font-semibold text-foreground truncate max-w-[160px] sm:max-w-none">
                        {crumb.label}
                      </BreadcrumbPage>
                    ) : (
                      <BreadcrumbLink
                        render={
                          <Link
                            href={crumb.href}
                            className="truncate max-w-[130px] sm:max-w-none"
                          >
                            {crumb.label}
                          </Link>
                        }
                      />
                    )}
                  </BreadcrumbItem>
                </span>
              ))}
            </BreadcrumbList>
          </Breadcrumb>
        </div>

        {/* Right Control Cluster — Uniform h-8 (32px) Optical Line */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0 window-no-drag">
          <Button
            variant="outline"
            size="sm"
            onClick={() => setCommandPaletteOpen(true)}
            aria-label={t(
              "nav.commandPalette",
              "কমান্ড প্যালেট ও দ্রুত অনুসন্ধান (Ctrl+K)"
            )}
            className="relative hidden sm:inline-flex h-8 w-44 md:w-56 lg:w-64 justify-start rounded-md border-border bg-card/85 pr-14 text-[13px] font-normal text-muted-foreground hover:bg-card hover:text-foreground"
          >
            <SearchIcon className="size-3.5 shrink-0 text-muted-foreground" />
            <span className="truncate">
              {t("common.searchPlaceholder", "খুঁজুন")}
            </span>
            <kbd className="pointer-events-none absolute right-1.5 top-1/2 -translate-y-1/2 hidden h-5 select-none items-center rounded-sm border border-border bg-muted/70 px-1.5 font-mono text-xs font-medium text-muted-foreground sm:inline-flex">
              Ctrl+K
            </kbd>
          </Button>

          <Button
            variant="ghost"
            size="icon-sm"
            onClick={() => setCommandPaletteOpen(true)}
            aria-label={t("common.search", "অনুসন্ধান করুন")}
            className="sm:hidden text-muted-foreground hover:text-foreground"
          >
            <SearchIcon className="size-4" />
          </Button>

          {canViewIssues && issuesSummary && (
            <Tooltip>
              <TooltipTrigger
                render={
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => openQuickFix()}
                    aria-label={
                      urgentIssuesCount > 0
                        ? locale === "en"
                          ? `Open Quick-Fix: ${urgentIssuesCount} issues`
                          : `দ্রুত সমস্যা সমাধান খুলুন: ${formattedIssuesCount}টি সমস্যা`
                        : hasOptionalHygiene
                          ? locale === "en"
                            ? `Reports ready, ${infoIssuesCount} optional data hygiene items to review`
                            : `রিপোর্ট প্রস্তুত, আরও ${formattedInfoCount}টি ঐচ্ছিক ডাটা মানোন্নয়ন বাকি`
                          : locale === "en"
                            ? "All readiness checks passed (Open Quick-Fix)"
                            : "সব যাচাই প্রস্তুত (সমস্যা কেন্দ্র খুলুন)"
                    }
                    className={cn(
                      "h-8 gap-1.5 px-2.5 text-xs font-medium",
                      urgentIssuesCount === 0
                        ? "border-[var(--status-success-border)] bg-[var(--status-success-bg)] text-[var(--status-success)] hover:bg-[var(--status-success-bg)]/80"
                        : hasIssueErrors
                          ? "border-destructive/40 bg-destructive/10 text-destructive hover:bg-destructive/15"
                          : "border-[var(--status-warning-border)] bg-[var(--status-warning-bg)] text-[var(--status-warning)] hover:bg-[var(--status-warning-bg)]/80"
                    )}
                  >
                    {urgentIssuesCount === 0 ? (
                      <CheckCircleIcon className="size-3.5 shrink-0" aria-hidden="true" />
                    ) : hasIssueErrors ? (
                      <ErrorCircleIcon className="size-3.5 shrink-0" aria-hidden="true" />
                    ) : (
                      <WarningIcon className="size-3.5 shrink-0" aria-hidden="true" />
                    )}
                    <span className="font-mono tabular-nums font-semibold">
                      {urgentIssuesCount === 0
                        ? locale === "en"
                          ? "Ready"
                          : "প্রস্তুত"
                        : formattedIssuesCount}
                    </span>
                    {hasOptionalHygiene && (
                      <span className="inline-flex items-center gap-1 pl-1.5 ml-0.5 border-l border-[var(--status-success-border)] text-muted-foreground font-mono tabular-nums text-[11px] font-semibold">
                        <span
                          aria-hidden="true"
                          className="size-1.5 rounded-full bg-[var(--status-warning-dot)]"
                        />
                        <span>{formattedInfoCount}</span>
                        <span className="hidden xl:inline font-sans font-medium">
                          {locale === "en" ? "optional" : "ঐচ্ছিক"}
                        </span>
                      </span>
                    )}
                    {urgentIssuesCount > 0 && (
                      <span className="hidden lg:inline">
                        {locale === "en"
                          ? urgentIssuesCount === 1
                            ? "issue"
                            : "issues"
                          : "সমস্যা"}
                      </span>
                    )}
                  </Button>
                }
              />
              <TooltipContent side="bottom">
                {urgentIssuesCount > 0
                  ? locale === "en"
                    ? `${urgentIssuesCount} report-readiness issue(s) — Click or press Alt+I to quick-fix`
                    : `${formattedIssuesCount}টি রিপোর্ট সমস্যা — দ্রুত সমাধান করতে ক্লিক করুন (Alt+I)`
                  : hasOptionalHygiene
                    ? locale === "en"
                      ? `Reports ready · ${infoIssuesCount} optional data hygiene item(s) need attention (Alt+I)`
                      : `রিপোর্ট প্রস্তুত · আরও ${formattedInfoCount}টি ঐচ্ছিক ডাটা মানোন্নয়ন বাকি আছে (Alt+I)`
                    : locale === "en"
                      ? "All report-readiness checks passed (Alt+I)"
                      : "সব রিপোর্ট যাচাই প্রস্তুত (Alt+I)"}
              </TooltipContent>
            </Tooltip>
          )}

          {canCreateContent && (
            <DropdownMenu>
              <DropdownMenuTrigger
                render={
                  <Button size="sm" className="h-8 gap-1.5 px-3">
                    <AddIcon className="size-3.5" />
                    <span className="hidden sm:inline">
                      {t("nav.newAction", "নতুন")}
                    </span>
                    <ChevronDownIcon className="size-3 opacity-75" />
                  </Button>
                }
              />
              <DropdownMenuContent align="end" className="w-52">
                <DropdownMenuGroup>
                  <DropdownMenuLabel>
                    {t("nav.quickActions", "দ্রুত অ্যাকশন")}
                  </DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  {hasPermission(actor?.role ?? "viewer", "people:create") && (
                    <DropdownMenuItem
                      render={
                        <Link
                          href="/people?action=new"
                          className="flex items-center gap-2 cursor-pointer"
                        >
                          <UserAddIcon className="size-4 text-muted-foreground" />
                          <span>
                            {t("nav.registerAnsar", "নতুন আনসার নিবন্ধন")}
                          </span>
                        </Link>
                      }
                    />
                  )}
                  {hasPermission(actor?.role ?? "viewer", "groups:create") && (
                    <DropdownMenuItem
                      render={
                        <Link
                          href="/groups?action=new"
                          className="flex items-center gap-2 cursor-pointer"
                        >
                          <GroupsIcon className="size-4 text-muted-foreground" />
                          <span>{t("nav.createGroup", "নতুন গ্রুপ তৈরি")}</span>
                        </Link>
                      }
                    />
                  )}
                  {hasPermission(actor?.role ?? "viewer", "imports:manage") && (
                    <DropdownMenuItem
                      render={
                        <Link
                          href="/imports/new"
                          className="flex items-center gap-2 cursor-pointer"
                        >
                          <SpreadsheetIcon className="size-4 text-muted-foreground" />
                          <span>
                            {t("nav.importFromFile", "ফাইল থেকে আনুন")}
                          </span>
                        </Link>
                      }
                    />
                  )}
                </DropdownMenuGroup>
              </DropdownMenuContent>
            </DropdownMenu>
          )}

          <LanguageSwitcher />

          <Tooltip>
            <TooltipTrigger
              render={
                <Button
                  variant="ghost"
                  size="icon-sm"
                  onClick={() => setShortcutsOpen(true)}
                  aria-label={
                    locale === "en" ? "Keyboard shortcuts (?)" : "কিবোর্ড শর্টকাট (?)"
                  }
                  className="text-muted-foreground hover:text-foreground hover:bg-sidebar-accent/70 hidden sm:inline-flex"
                >
                  <KeyboardIcon className="size-4" />
                </Button>
              }
            />
            <TooltipContent side="bottom">
              {locale === "en" ? "Keyboard shortcuts (?)" : "কিবোর্ড শর্টকাট (?)"}
            </TooltipContent>
          </Tooltip>

          {mounted && (
            <Tooltip>
              <TooltipTrigger
                render={
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    onClick={() => setTheme(isDark ? "light" : "dark")}
                    aria-label={
                      isDark
                        ? t("nav.themeLight", "হালকা থিম")
                        : t("nav.themeDark", "অন্ধকার থিম")
                    }
                    className="text-muted-foreground hover:text-foreground hover:bg-sidebar-accent/70"
                  >
                    <MorphIcon iconKey={isDark ? "sun" : "moon"}>
                      {isDark ? (
                        <SunIcon className="size-4" />
                      ) : (
                        <MoonIcon className="size-4" />
                      )}
                    </MorphIcon>
                  </Button>
                }
              />
              <TooltipContent side="bottom">
                {isDark
                  ? `${t("nav.themeLight", "হালকা থিম")} (Ctrl+D)`
                  : `${t("nav.themeDark", "অন্ধকার থিম")} (Ctrl+D)`}
              </TooltipContent>
            </Tooltip>
          )}
        </div>
      </header>

      <CommandPalette
        open={commandPaletteOpen}
        onOpenChange={setCommandPaletteOpen}
      />

      <KeyboardShortcutsDialog
        open={shortcutsOpen}
        onOpenChange={setShortcutsOpen}
      />

      {dbStatus === "disconnected" && (
        <div
          role="alert"
          className="mx-2 mb-1.5 rounded-lg bg-destructive text-destructive-foreground px-4 py-2 text-xs sm:text-sm font-medium flex items-center justify-center gap-3"
        >
          <WarningIcon className="size-4 shrink-0" aria-hidden="true" />
          <span>
            {locale === "en"
              ? "Database connection lost. Retry to reconnect."
              : "ডাটাবেজ সংযোগ বিচ্ছিন্ন হয়েছে। সংযোগ পুনরায় যাচাই করুন।"}
          </span>
          <Button
            type="button"
            variant="secondary"
            size="xs"
            onClick={() => window.location.reload()}
          >
            {locale === "en" ? "Retry" : "পুনরায় চেষ্টা করুন"}
          </Button>
        </div>
      )}
    </>
  );
}
