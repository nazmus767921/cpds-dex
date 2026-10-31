"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { useRouter } from "next/navigation";
import { Moon, Sun, Database, LogOut, UserCheck, Menu } from "lucide-react";
import { useTheme } from "next-themes";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { signOut } from "@/lib/auth-client";
import { ROLE_LABELS_BN, type Role } from "@/domain/authorization";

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
}

export function AppHeader({
  actor,
  onToggleMobileNav,
  mobileNavOpen = false,
}: AppHeaderProps) {
  const router = useRouter();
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

  return (
    <header className="flex h-16 shrink-0 items-center justify-between border-b border-border bg-card px-4 sm:px-6">
      <div className="flex items-center gap-2 sm:gap-3">
        {onToggleMobileNav && (
          <Button
            variant="ghost"
            size="icon-sm"
            onClick={onToggleMobileNav}
            aria-expanded={mobileNavOpen}
            aria-controls="mobile-sidebar-drawer"
            aria-label={mobileNavOpen ? "নেভিগেশন মেনু বন্ধ করুন" : "নেভিগেশন মেনু খুলুন"}
            className="md:hidden text-foreground"
          >
            <Menu className="size-5" />
          </Button>
        )}
        <div className="flex items-center gap-2">
          <h1 className="text-sm sm:text-base font-semibold tracking-tight text-foreground truncate max-w-[200px] sm:max-w-none">
            ব্যক্তি তথ্য ও সাংগঠনিক রিপোর্টিং সিস্টেম
          </h1>
          <Badge
            variant="secondary"
            className="hidden text-[10px] font-normal lg:inline-flex"
          >
            ফেজ ১: নিরাপত্তা ও আরবিএসি সক্রিয়
          </Badge>
        </div>
      </div>

      <div className="flex items-center gap-2 sm:gap-3">
        {/* Database Health Pill */}
        <div
          role="status"
          aria-live="polite"
          className="hidden items-center gap-1.5 md:flex"
        >
          {dbStatus === "checking" && (
            <Badge variant="outline" className="gap-1.5 text-amber-700 dark:text-amber-400 font-normal">
              <Database className="size-3 text-muted-foreground" />
              <span className="size-1.5 motion-safe:animate-pulse rounded-full bg-amber-500" />
              ডাটাবেজ: যাচাই হচ্ছে...
            </Badge>
          )}
          {dbStatus === "connected" && (
            <Badge variant="outline" className="gap-1.5 text-emerald-700 dark:text-emerald-400 font-normal">
              <Database className="size-3 text-muted-foreground" />
              <span className="size-1.5 rounded-full bg-emerald-500" />
              ডাটাবেজ: সংযুক্ত
            </Badge>
          )}
          {dbStatus === "disconnected" && (
            <Badge variant="outline" className="gap-1.5 text-rose-700 dark:text-rose-400 font-normal">
              <Database className="size-3 text-muted-foreground" />
              <span className="size-1.5 rounded-full bg-rose-500" />
              ডাটাবেজ: বিচ্ছিন্ন
            </Badge>
          )}
        </div>

        {/* Authenticated Actor Badge & Sign Out */}
        {actor && (
          <div className="flex items-center gap-2 sm:gap-2.5 rounded-lg border border-border bg-background px-2.5 sm:px-3 py-1.5 text-xs">
            <UserCheck className="size-3.5 text-primary shrink-0 hidden sm:block" />
            <div className="flex flex-col">
              <span className="font-semibold text-foreground text-xs leading-tight truncate max-w-[100px] sm:max-w-[140px]">
                {actor.name}
              </span>
              <span className="text-[10px] text-muted-foreground leading-tight hidden sm:inline">
                {ROLE_LABELS_BN[actor.role]}
              </span>
            </div>
            <Button
              variant="outline"
              size="xs"
              onClick={handleSignOut}
              disabled={signingOut}
              data-testid="sign-out-button"
              className="ml-1 h-7 px-2 text-xs"
              aria-label="লগআউট করুন"
            >
              <LogOut className="mr-1 size-3" />
              <span className="hidden sm:inline">{signingOut ? "হচ্ছে..." : "লগআউট"}</span>
            </Button>
          </div>
        )}

        {/* Theme Toggle */}
        {mounted && (
          <Button
            variant="ghost"
            size="icon-sm"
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
        )}
      </div>
    </header>
  );
}
