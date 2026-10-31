"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { useRouter } from "next/navigation";
import { Moon, Sun, Database, LogOut, UserCheck } from "lucide-react";
import { useTheme } from "next-themes";
import { Button } from "@/components/ui/button";
import { signOut } from "@/lib/auth-client";
import { ROLE_LABELS_BN, type Role } from "@/domain/authorization";

const subscribe = () => () => {};

export interface HeaderActorInfo {
  id: string;
  name: string;
  email: string;
  role: Role;
}

export function AppHeader({ actor }: { actor?: HeaderActorInfo | null }) {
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
    <header className="flex h-16 shrink-0 items-center justify-between border-b border-border bg-card px-6">
      <div className="flex items-center gap-3">
        <h1 className="text-base font-semibold tracking-tight text-foreground">
          ব্যক্তি তথ্য ও সাংগঠনিক রিপোর্টিং সিস্টেম
        </h1>
        <span className="hidden rounded-full bg-muted px-2.5 py-0.5 text-xs font-medium text-muted-foreground sm:inline-block">
          ফেজ ১: নিরাপত্তা ও আরবিএসি সক্রিয়
        </span>
      </div>

      <div className="flex items-center gap-3">
        {/* Database Health Pill */}
        <div className="hidden items-center gap-2 rounded-full border border-border bg-background px-3 py-1 text-xs md:flex">
          <Database className="size-3.5 text-muted-foreground" />
          <span className="text-muted-foreground">ডাটাবেজ:</span>
          {dbStatus === "checking" && (
            <span className="flex items-center gap-1.5 text-amber-600">
              <span className="size-2 animate-pulse rounded-full bg-amber-500" />
              যাচাই হচ্ছে...
            </span>
          )}
          {dbStatus === "connected" && (
            <span className="flex items-center gap-1.5 font-medium text-emerald-600">
              <span className="size-2 rounded-full bg-emerald-500" />
              সংযুক্ত
            </span>
          )}
          {dbStatus === "disconnected" && (
            <span className="flex items-center gap-1.5 font-medium text-rose-600">
              <span className="size-2 rounded-full bg-rose-500" />
              বিচ্ছিন্ন
            </span>
          )}
        </div>

        {/* Authenticated Actor Badge & Sign Out */}
        {actor && (
          <div className="flex items-center gap-2.5 rounded-lg border border-border bg-background px-3 py-1.5 text-xs">
            <UserCheck className="size-3.5 text-primary" />
            <div className="flex flex-col">
              <span className="font-semibold text-foreground">{actor.name}</span>
              <span className="text-[10px] text-muted-foreground">
                {ROLE_LABELS_BN[actor.role]} • {actor.email}
              </span>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={handleSignOut}
              disabled={signingOut}
              data-testid="sign-out-button"
              className="ml-1 h-7 px-2.5 text-xs"
            >
              <LogOut className="mr-1 size-3.5" />
              {signingOut ? "লগআউট হচ্ছে..." : "লগআউট"}
            </Button>
          </div>
        )}

        {/* Theme Toggle */}
        {mounted && (
          <Button
            variant="ghost"
            size="icon-sm"
            onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
            aria-label="Toggle Theme"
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
