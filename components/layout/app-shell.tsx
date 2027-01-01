"use client";

import { ReactNode, useState, useEffect, useCallback, Suspense } from "react";
import { AppSidebar } from "./app-sidebar";
import { AppHeader, type HeaderActorInfo } from "./app-header";
import { BreadcrumbProvider } from "./breadcrumb-context";
import { TopProgressBar } from "./top-progress-bar";
import { IssuesProvider } from "@/features/issues/components/issues-provider";
import { QuickFixSheet } from "@/features/issues/components/quick-fix-sheet";
import type { IssuesSummaryCounts } from "@/features/issues/types";
import { cn } from "@/lib/utils";

interface AppShellProps {
  children: ReactNode;
  actor?: HeaderActorInfo | null;
  initialIssuesSummary?: IssuesSummaryCounts | null;
}

const STORAGE_KEY = "cpds:sidebar:collapsed";

function AppSidebarFallback({ collapsed }: { collapsed?: boolean }) {
  return (
    <aside
      className={cn(
        "hidden md:flex flex-col bg-sidebar select-none shrink-0",
        collapsed ? "w-16" : "w-56"
      )}
      aria-busy="true"
      aria-label="নেভিগেশন লোড হচ্ছে"
    >
      <div className="flex h-12 items-center gap-2.5 px-3">
        <div className="size-7 rounded-md bg-muted motion-safe:animate-pulse" />
        {!collapsed && (
          <div className="h-4 w-28 bg-muted motion-safe:animate-pulse rounded-sm" />
        )}
      </div>
      <div className="flex-1 px-2.5 py-2 space-y-1.5">
        {[1, 2, 3, 4, 5].map((i) => (
          <div
            key={i}
            className="h-8.5 rounded-md bg-muted/60 motion-safe:animate-pulse"
          />
        ))}
      </div>
    </aside>
  );
}

function AppHeaderFallback() {
  return (
    <header className="h-12 bg-sidebar flex items-center justify-between px-3 sm:px-3.5 shrink-0">
      <div className="h-4 w-36 bg-muted motion-safe:animate-pulse rounded-sm" />
      <div className="flex items-center gap-2">
        <div className="h-8 w-28 bg-muted motion-safe:animate-pulse rounded-md" />
        <div className="size-8 rounded-md bg-muted motion-safe:animate-pulse" />
      </div>
    </header>
  );
}

export function AppShell({
  children,
  actor,
  initialIssuesSummary = null,
}: AppShellProps) {
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved === "true") {
        queueMicrotask(() => {
          setSidebarCollapsed(true);
        });
      }
    } catch {
      // Ignore localStorage errors
    }
  }, []);

  const closeMobileNav = useCallback(() => {
    setMobileNavOpen(false);
  }, []);

  const toggleMobileNav = useCallback(() => {
    setMobileNavOpen((prev) => !prev);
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

  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "b") {
        const tag = (e.target as HTMLElement)?.tagName?.toLowerCase();
        if (tag === "input" || tag === "textarea") return;

        e.preventDefault();
        toggleSidebarCollapse();
        return;
      }

      if (
        (e.metaKey || e.ctrlKey) &&
        !e.altKey &&
        !e.shiftKey &&
        (e.code === "KeyF" || e.key.toLowerCase() === "f")
      ) {
        const openDialog = document.querySelector<HTMLElement>(
          '[role="dialog"][data-open], [role="dialog"][data-state="open"], [data-slot="dialog-content"][data-open], [data-slot="dialog-content"][data-state="open"]'
        );
        const searchRoot: ParentNode = openDialog ?? document;
        const candidates = Array.from(
          searchRoot.querySelectorAll<HTMLInputElement>(
            'input[data-page-search]:not([disabled])'
          )
        )
          .filter((el) => el.getClientRects().length > 0 && el.tabIndex !== -1)
          .sort((a, b) => {
            const rank = (el: HTMLInputElement) =>
              el.dataset.pageSearch === "secondary" ? 1 : 0;
            return rank(a) - rank(b);
          });
        if (candidates.length === 0) return;

        const currentIndex = candidates.indexOf(
          document.activeElement as HTMLInputElement
        );
        const target =
          currentIndex === -1
            ? candidates[0]
            : candidates[(currentIndex + 1) % candidates.length];

        e.preventDefault();
        target.focus();
        target.select();
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [toggleSidebarCollapse]);

  return (
    <IssuesProvider
      initialSummary={initialIssuesSummary}
      enabled={Boolean(actor)}
    >
      <BreadcrumbProvider>
        <Suspense fallback={null}>
          <TopProgressBar />
        </Suspense>
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-[60] focus:rounded-md focus:bg-primary focus:px-3 focus:py-1.5 focus:text-xs focus:font-medium focus:text-primary-foreground focus:outline-none focus:ring-2 focus:ring-ring"
      >
        মূল কনটেন্টে যান
      </a>
      {/* Studio L-Frame Outer Plane (--sidebar) */}
      <div className="fixed inset-0 flex h-dvh w-full overflow-hidden bg-sidebar">
        <Suspense fallback={<AppSidebarFallback collapsed={sidebarCollapsed} />}>
          <AppSidebar
            actorRole={actor?.role}
            mobileOpen={mobileNavOpen}
            onCloseMobile={closeMobileNav}
            collapsed={sidebarCollapsed}
            onToggleCollapse={toggleSidebarCollapse}
          />
        </Suspense>

        <div className="flex flex-1 flex-col overflow-hidden min-w-0">
          <Suspense fallback={<AppHeaderFallback />}>
            <AppHeader
              actor={actor}
              mobileNavOpen={mobileNavOpen}
              onToggleMobileNav={toggleMobileNav}
              collapsed={sidebarCollapsed}
              onToggleCollapse={toggleSidebarCollapse}
            />
          </Suspense>

          {/* Inset Command Workspace Sheet */}
          <main
            id="main-content"
            tabIndex={-1}
            className="relative flex-1 overflow-y-auto bg-background border-t border-border md:border md:rounded-lg md:m-2 md:mt-0 px-2.5 py-2.5 sm:px-3 sm:py-3 scroll-pt-12 flex flex-col min-h-0 outline-none"
          >
            <div className="w-full max-w-[1680px] mx-auto flex-1 flex flex-col min-h-0">
              {children}
            </div>
          </main>
        </div>
      </div>
      <QuickFixSheet />
    </BreadcrumbProvider>
    </IssuesProvider>
  );
}
