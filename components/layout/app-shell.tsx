"use client";

import { ReactNode, useState, useEffect, useCallback, Suspense } from "react";
import { AppSidebar } from "./app-sidebar";
import { AppHeader, type HeaderActorInfo } from "./app-header";
import { BreadcrumbProvider } from "./breadcrumb-context";
import { TopProgressBar } from "./top-progress-bar";
import { cn } from "@/lib/utils";

interface AppShellProps {
  children: ReactNode;
  actor?: HeaderActorInfo | null;
}

const STORAGE_KEY = "cpds:sidebar:collapsed";

function AppSidebarFallback({ collapsed }: { collapsed?: boolean }) {
  return (
    <aside
      className={cn(
        "hidden lg:flex flex-col border-r border-border bg-card select-none shrink-0 transition-all duration-200",
        collapsed ? "w-14" : "w-60"
      )}
      aria-busy="true"
      aria-label="নেভিগেশন লোড হচ্ছে"
    >
      <div className="flex h-14 items-center gap-3 px-4 border-b border-border/70">
        <div className="size-8 rounded-md bg-muted animate-pulse" />
        {!collapsed && <div className="h-4 w-28 bg-muted animate-pulse rounded" />}
      </div>
      <div className="flex-1 p-3 space-y-2">
        {[1, 2, 3, 4, 5].map((i) => (
          <div key={i} className="h-9 rounded-md bg-muted/60 animate-pulse" />
        ))}
      </div>
    </aside>
  );
}

function AppHeaderFallback() {
  return (
    <header className="h-14 border-b border-border bg-background/95 flex items-center justify-between px-4 sm:px-6 shrink-0">
      <div className="h-4 w-40 bg-muted animate-pulse rounded" />
      <div className="flex items-center gap-2">
        <div className="h-8 w-24 bg-muted animate-pulse rounded" />
        <div className="size-8 rounded-full bg-muted animate-pulse" />
      </div>
    </header>
  );
}

export function AppShell({ children, actor }: AppShellProps) {
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);

  // Restore sidebar collapsed preference from localStorage
  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved === "true") {
        queueMicrotask(() => {
          setSidebarCollapsed(true);
        });
      }
    } catch {
      // Ignore localStorage errors (e.g. private mode)
    }
  }, []);

  const toggleSidebarCollapse = useCallback(() => {
    setSidebarCollapsed((prev) => {
      const next = !prev;
      try {
        localStorage.setItem(STORAGE_KEY, String(next));
      } catch {
        // Ignore
      }
      return next;
    });
  }, []);

  // Global keyboard shortcut: Cmd+B / Ctrl+B to toggle sidebar
  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "b") {
        // Avoid intercepting inside input / textarea
        const tag = (e.target as HTMLElement)?.tagName?.toLowerCase();
        if (tag === "input" || tag === "textarea") return;

        e.preventDefault();
        toggleSidebarCollapse();
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [toggleSidebarCollapse]);

  return (
    <BreadcrumbProvider>
      <Suspense fallback={null}>
        <TopProgressBar />
      </Suspense>
      <div className="fixed inset-0 flex h-dvh w-full overflow-hidden bg-background">
        <Suspense fallback={<AppSidebarFallback collapsed={sidebarCollapsed} />}>
          <AppSidebar
            actorRole={actor?.role}
            mobileOpen={mobileNavOpen}
            onCloseMobile={() => setMobileNavOpen(false)}
            collapsed={sidebarCollapsed}
            onToggleCollapse={toggleSidebarCollapse}
          />
        </Suspense>
        <div className="flex flex-1 flex-col overflow-hidden min-w-0">
          <Suspense fallback={<AppHeaderFallback />}>
            <AppHeader
              actor={actor}
              mobileNavOpen={mobileNavOpen}
              onToggleMobileNav={() => setMobileNavOpen((prev) => !prev)}
              collapsed={sidebarCollapsed}
              onToggleCollapse={toggleSidebarCollapse}
            />
          </Suspense>
          <main className="relative flex-1 overflow-y-auto px-4 pt-3 pb-3 sm:px-6 sm:pt-4 sm:pb-4 scroll-pt-16 bg-background flex flex-col min-h-0">
            <div className="w-full flex-1 flex flex-col min-h-0">{children}</div>
          </main>
        </div>
      </div>
    </BreadcrumbProvider>
  );
}
