"use client";

import { useEffect, useState, useSyncExternalStore, useMemo } from "react";
import { usePathname } from "next/navigation";
import Link from "next/link";
import {
  Moon,
  Sun,
  Menu,
  PanelLeft,
  Plus,
  UserPlus,
  UsersRound,
  FileSpreadsheet,
  ChevronDown,
  AlertTriangle,
  Search,
} from "lucide-react";
import { useTheme } from "next-themes";
import { Button } from "@/components/ui/button";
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
import { type Role, hasPermission } from "@/domain/authorization";
import { useBreadcrumb } from "./breadcrumb-context";
import { CommandPalette } from "./command-palette";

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
  dashboard: "হোম",
  people: "আনসার",
  groups: "গ্রুপ",
  reports: "রিপোর্ট",
  combined: "সম্মিলিত রিপোর্ট",
  history: "আগের রিপোর্ট",
  imports: "ইম্পোর্ট হিস্টরি",
  new: "নতুন",
  admin: "প্রশাসন",
  settings: "সিস্টেম সেটিংস",
  designations: "পদবি ক্যাটালগ",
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
  const { theme, setTheme } = useTheme();
  const [dbStatus, setDbStatus] = useState<
    "checking" | "connected" | "disconnected"
  >("checking");
  const [commandPaletteOpen, setCommandPaletteOpen] = useState(false);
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

  return (
    <>
      <header className="flex h-16 shrink-0 items-center justify-between border-b border-border bg-card px-4 sm:px-6 select-none">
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
                সাইডবার {collapsed ? "প্রসারিত" : "সংকোচন"} করুন (Ctrl+B)
              </TooltipContent>
            </Tooltip>
          )}

          <div className="hidden md:block h-4 w-px bg-border/80" aria-hidden="true" />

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

        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
          <Button
            variant="outline"
            size="sm"
            onClick={() => setCommandPaletteOpen(true)}
            aria-label="কমান্ড প্যালেট ও দ্রুত অনুসন্ধান (Ctrl+K)"
            className="relative hidden sm:inline-flex h-8 w-44 md:w-56 lg:w-64 justify-start rounded-md bg-muted/40 text-xs font-normal text-muted-foreground shadow-none hover:bg-muted/70 hover:text-foreground"
          >
            <Search className="mr-2 size-3.5 shrink-0" />
            <span className="truncate">খুঁজুন...</span>
            <kbd className="pointer-events-none absolute right-1.5 top-1.5 hidden h-5 select-none items-center gap-0.5 rounded border border-border/60 bg-muted px-1.5 font-mono text-[10px] font-medium opacity-100 sm:inline-flex">
              Ctrl+K
            </kbd>
          </Button>

          <Button
            variant="ghost"
            size="icon-xs"
            onClick={() => setCommandPaletteOpen(true)}
            aria-label="অনুসন্ধান করুন"
            className="sm:hidden text-muted-foreground hover:text-foreground"
          >
            <Search className="size-4" />
          </Button>

          {canCreateContent && (
            <DropdownMenu>
              <DropdownMenuTrigger
                render={
                  <Button size="xs" className="gap-1.5 font-medium">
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
                          <span>নতুন আনসার নিবন্ধন</span>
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
                          <span>ফাইল থেকে আনুন</span>
                        </Link>
                      }
                    />
                  )}
                </DropdownMenuGroup>
              </DropdownMenuContent>
            </DropdownMenu>
          )}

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
        </div>
      </header>

      <CommandPalette
        open={commandPaletteOpen}
        onOpenChange={setCommandPaletteOpen}
      />

      {dbStatus === "disconnected" && (
        <div
          role="alert"
          className="bg-destructive text-destructive-foreground px-4 py-2 text-xs sm:text-sm font-medium flex items-center justify-center gap-2"
        >
          <AlertTriangle className="size-4 shrink-0" />
          <span>ডাটাবেজ সংযোগ বিচ্ছিন্ন হয়েছে।</span>
        </div>
      )}
    </>
  );
}
