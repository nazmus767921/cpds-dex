"use client";

import { useEffect, useState, useSyncExternalStore, useMemo } from "react";
import { useRouter, usePathname } from "next/navigation";
import Link from "next/link";
import {
  Moon,
  Sun,
  Database,
  LogOut,
  Menu,
  PanelLeft,
  Plus,
  UserPlus,
  UsersRound,
  FileSpreadsheet,
  FileText,
  ChevronDown,
  Shield,
  Layers,
  Keyboard,
} from "lucide-react";
import { useTheme } from "next-themes";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { cn } from "@/lib/utils";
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
import { signOut } from "@/lib/auth-client";
import { ROLE_LABELS_BN, type Role, hasPermission } from "@/domain/authorization";
import { useBreadcrumb } from "./breadcrumb-context";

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

const ROUTE_LABELS: Record<string, string> = {
  dashboard: "ড্যাশবোর্ড",
  people: "ব্যক্তি তালিকা",
  groups: "গ্রুপ ব্যবস্থাপনা",
  reports: "রিপোর্ট",
  combined: "সম্মিলিত রিপোর্ট",
  history: "প্রতিবেদন ইতিহাস",
  imports: "সিএসভি ইম্পোর্ট",
  new: "নতুন",
  users: "ব্যবহারকারী ব্যবস্থাপনা",
  designations: "পদবি ক্যাটালগ",
  "audit-logs": "অডিট লগ",
  settings: "সিস্টেম সেটিংস",
};

export function AppHeader({
  actor,
  onToggleMobileNav,
  mobileNavOpen = false,
  collapsed = false,
  onToggleCollapse,
}: AppHeaderProps) {
  const router = useRouter();
  const pathname = usePathname();
  const { titles } = useBreadcrumb();
  const { theme, setTheme } = useTheme();
  const [dbStatus, setDbStatus] = useState<
    "checking" | "connected" | "disconnected"
  >("checking");
  const [signingOut, setSigningOut] = useState(false);
  const mounted = useSyncExternalStore(
    subscribe,
    () => true,
    () => false
  );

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

  async function handleSignOut() {
    setSigningOut(true);
    try {
      await signOut();
      router.push("/login");
      router.refresh();
    } finally {
      setSigningOut(false);
    }
  }

  // Generate dynamic breadcrumb segments from pathname
  const breadcrumbs = useMemo(() => {
    const segments = pathname.split("/").filter(Boolean);
    const crumbs: { href: string; label: string; isLast: boolean }[] = [];

    let currentHref = "";
    for (let i = 0; i < segments.length; i++) {
      const seg = segments[i];
      currentHref += `/${seg}`;
      const isLast = i === segments.length - 1;
      const customTitle = titles[seg] || titles[currentHref];
      const label =
        customTitle ||
        ROUTE_LABELS[seg] ||
        (isIdLike(seg) ? "বিস্তারিত" : decodeURIComponent(seg));
      crumbs.push({ href: currentHref, label, isLast });
    }
    return crumbs;
  }, [pathname, titles]);

  const canCreateContent =
    actor?.role &&
    (hasPermission(actor.role, "people:create") ||
      hasPermission(actor.role, "groups:create") ||
      hasPermission(actor.role, "imports:manage"));

  const userInitials = (() => {
    if (!actor?.name) return "ইউ";
    const parts = actor.name.trim().split(" ");
    if (parts.length >= 2) {
      return (parts[0][0] + parts[1][0]).toUpperCase();
    }
    return actor.name.slice(0, 2).toUpperCase();
  })();

  return (
    <header className="flex h-16 shrink-0 items-center justify-between border-b border-border bg-card px-4 sm:px-6 select-none">
      {/* Left Section: Mobile Toggle, Desktop Collapse, Dynamic Breadcrumb */}
      <div className="flex items-center gap-2.5 sm:gap-3.5 min-w-0">
        {onToggleMobileNav && (
          <Button
            variant="ghost"
            size="icon-xs"
            onClick={onToggleMobileNav}
            aria-expanded={mobileNavOpen}
            aria-label={mobileNavOpen ? "নেভিগেশন মেনু বন্ধ করুন" : "নেভিগেশন মেনু খুলুন"}
            className="md:hidden text-foreground"
          >
            <Menu className="size-4" />
          </Button>
        )}

        {onToggleCollapse && (
          <Tooltip>
            <TooltipTrigger
              render={
                <Button
                  variant="ghost"
                  size="icon-xs"
                  onClick={onToggleCollapse}
                  aria-label="সাইডবার টগল করুন"
                  className="hidden md:inline-flex text-muted-foreground hover:text-foreground"
                >
                  <PanelLeft className="size-4" />
                </Button>
              }
            />
            <TooltipContent side="bottom" className="text-xs">
              সাইডবার {collapsed ? "প্রসারিত" : "সংকোচন"} করুন (⌘B)
            </TooltipContent>
          </Tooltip>
        )}

        <div className="hidden md:block h-4 w-px bg-border/80" aria-hidden="true" />

        {/* Dynamic Breadcrumbs */}
        <Breadcrumb className="truncate">
          <BreadcrumbList>
            <BreadcrumbItem>
              <BreadcrumbLink
                render={
                  <Link href="/dashboard" className="text-muted-foreground hover:text-foreground">
                    হোম
                  </Link>
                }
              />
            </BreadcrumbItem>

            {breadcrumbs.map((crumb) => (
              <span key={crumb.href} className="inline-flex items-center gap-1.5 sm:gap-2">
                <BreadcrumbSeparator />
                <BreadcrumbItem>
                  {crumb.isLast ? (
                    <BreadcrumbPage className="font-semibold text-foreground truncate max-w-[140px] sm:max-w-none">
                      {crumb.label}
                    </BreadcrumbPage>
                  ) : (
                    <BreadcrumbLink
                      render={
                        <Link href={crumb.href} className="truncate max-w-[120px] sm:max-w-none">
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

      {/* Right Section: Quick Action Button, Discreet DB Status, Theme Toggle, User Dropdown */}
      <div className="flex items-center gap-2 sm:gap-3 shrink-0">
        {/* Global Action-Oriented Quick Action Dropdown */}
        {canCreateContent && (
          <DropdownMenu>
            <DropdownMenuTrigger
              render={
                <Button size="xs" className="gap-1.5 font-medium shadow-2xs">
                  <Plus className="size-3.5" />
                  <span className="hidden sm:inline">নতুন</span>
                  <ChevronDown className="size-3 opacity-70" />
                </Button>
              }
            />
            <DropdownMenuContent align="end" className="w-52">
              <DropdownMenuGroup>
                <DropdownMenuLabel className="text-xs font-semibold">
                  দ্রুত অ্যাকশন
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                {hasPermission(actor?.role ?? "viewer", "people:create") && (
                  <DropdownMenuItem
                    render={
                      <Link href="/people?action=new" className="flex items-center gap-2 cursor-pointer">
                        <UserPlus className="size-4 text-primary" />
                        <span>নতুন ব্যক্তি নিবন্ধন</span>
                      </Link>
                    }
                  />
                )}
                {hasPermission(actor?.role ?? "viewer", "groups:create") && (
                  <DropdownMenuItem
                    render={
                      <Link href="/groups?action=new" className="flex items-center gap-2 cursor-pointer">
                        <UsersRound className="size-4 text-primary" />
                        <span>নতুন গ্রুপ তৈরি</span>
                      </Link>
                    }
                  />
                )}
                {hasPermission(actor?.role ?? "viewer", "imports:manage") && (
                  <DropdownMenuItem
                    render={
                      <Link href="/imports/new" className="flex items-center gap-2 cursor-pointer">
                        <FileSpreadsheet className="size-4 text-primary" />
                        <span>সিএসভি ফাইল আপলোড</span>
                      </Link>
                    }
                  />
                )}
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  render={
                    <Link href="/reports/combined" className="flex items-center gap-2 cursor-pointer">
                      <FileText className="size-4 text-muted-foreground" />
                      <span>সম্মিলিত রিপোর্ট দেখুন</span>
                    </Link>
                  }
                />
              </DropdownMenuGroup>
            </DropdownMenuContent>
          </DropdownMenu>
        )}

        {/* Minimalist Solid Database Health Indicator (NO pulse dot) */}
        <Tooltip>
          <TooltipTrigger
            render={
              <div
                role="status"
                aria-live="polite"
                aria-label={
                  dbStatus === "connected"
                    ? "ডাটাবেজ সংযুক্ত"
                    : dbStatus === "checking"
                      ? "ডাটাবেজ যাচাই হচ্ছে"
                      : "ডাটাবেজ বিচ্ছিন্ন"
                }
                className="hidden sm:flex items-center gap-1.5 px-2 py-1 rounded-md border border-border text-xs text-muted-foreground cursor-default"
              >
                <Database className="size-3.5 text-muted-foreground" />
                <span
                  className={cn(
                    "size-2 rounded-full",
                    dbStatus === "connected" && "bg-emerald-500",
                    dbStatus === "checking" && "bg-amber-500",
                    dbStatus === "disconnected" && "bg-rose-500"
                  )}
                />
                <span className="font-mono text-[11px] hidden lg:inline">
                  {dbStatus === "connected" ? "অনলাইন" : dbStatus === "checking" ? "যাচাই" : "অফলাইন"}
                </span>
              </div>
            }
          />
          <TooltipContent side="bottom" className="text-xs">
            {dbStatus === "connected"
              ? "ডাটাবেজ: সক্রিয় ও সংযুক্ত"
              : dbStatus === "checking"
                ? "ডাটাবেজ: সংযোগ যাচাই করা হচ্ছে..."
                : "ডাটাবেজ: সংযোগ বিচ্ছিন্ন"}
          </TooltipContent>
        </Tooltip>

        {/* Theme Switcher Button */}
        {mounted && (
          <Tooltip>
            <TooltipTrigger
              render={
                <Button
                  variant="ghost"
                  size="icon-xs"
                  onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
                  aria-label={theme === "dark" ? "হালকা থিম চালু করুন" : "অন্ধকার থিম চালু করুন"}
                  className="text-muted-foreground hover:text-foreground"
                >
                  {theme === "dark" ? (
                    <Sun className="size-4" />
                  ) : (
                    <Moon className="size-4" />
                  )}
                </Button>
              }
            />
            <TooltipContent side="bottom" className="text-xs">
              {theme === "dark" ? "হালকা থিম" : "অন্ধকার থিম"}
            </TooltipContent>
          </Tooltip>
        )}

        {/* User Profile Avatar Dropdown Menu */}
        {actor && (
          <DropdownMenu>
            <DropdownMenuTrigger
              render={
                <Button
                  variant="ghost"
                  size="sm"
                  className="gap-2 px-1.5 py-1 hover:bg-muted/60 focus-visible:ring-2 focus-visible:ring-ring"
                  aria-label="ব্যবহারকারী অ্যাকাউন্ট মেনু"
                >
                  <Avatar size="sm" className="size-7 border border-border">
                    <AvatarFallback className="text-[11px] font-semibold bg-primary/10 text-primary">
                      {userInitials}
                    </AvatarFallback>
                  </Avatar>
                  <div className="flex flex-col text-left hidden sm:block">
                    <span className="text-xs font-semibold leading-tight text-foreground truncate max-w-[110px]">
                      {actor.name}
                    </span>
                    <span className="text-[10px] text-muted-foreground leading-none">
                      {ROLE_LABELS_BN[actor.role]}
                    </span>
                  </div>
                  <ChevronDown className="size-3 text-muted-foreground hidden sm:block" />
                </Button>
              }
            />
            <DropdownMenuContent align="end" className="w-56">
              <div className="p-2">
                <div className="flex items-center gap-2">
                  <Avatar size="default" className="size-9 border border-border">
                    <AvatarFallback className="text-xs font-semibold bg-primary/10 text-primary">
                      {userInitials}
                    </AvatarFallback>
                  </Avatar>
                  <div className="flex flex-col min-w-0">
                    <span className="text-sm font-semibold text-foreground truncate">
                      {actor.name}
                    </span>
                    <span className="text-xs text-muted-foreground truncate">
                      {actor.email}
                    </span>
                  </div>
                </div>
                <div className="mt-2 flex items-center gap-1.5">
                  <Badge variant="secondary" className="text-[10px] font-normal">
                    <Shield className="size-3 mr-1 text-primary" />
                    {ROLE_LABELS_BN[actor.role]}
                  </Badge>
                  <Badge variant="outline" className="text-[10px] font-mono font-normal">
                    {actor.role}
                  </Badge>
                </div>
              </div>

              <DropdownMenuSeparator />

              <DropdownMenuGroup>
                {actor.role === "admin" && (
                  <DropdownMenuItem
                    render={
                      <Link href="/audit-logs" className="flex items-center gap-2 cursor-pointer">
                        <Layers className="size-4 text-muted-foreground" />
                        <span>সিস্টেম অডিট লগ</span>
                      </Link>
                    }
                  />
                )}
                <DropdownMenuItem
                  render={
                    <div className="flex items-center justify-between w-full text-xs text-muted-foreground">
                      <span className="flex items-center gap-2">
                        <Keyboard className="size-4" />
                        <span>সাইডবার শর্টকাট</span>
                      </span>
                      <kbd className="font-mono text-[10px] px-1.5 py-0.5 rounded border border-border bg-muted">
                        ⌘B
                      </kbd>
                    </div>
                  }
                />
              </DropdownMenuGroup>

              <DropdownMenuSeparator />

              <DropdownMenuItem
                variant="destructive"
                onClick={handleSignOut}
                disabled={signingOut}
                data-testid="sign-out-button"
                className="cursor-pointer"
              >
                <LogOut className="size-4 mr-2" />
                <span>{signingOut ? "লগআউট হচ্ছে..." : "লগআউট করুন"}</span>
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        )}
      </div>
    </header>
  );
}
