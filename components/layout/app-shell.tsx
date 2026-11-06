"use client";

import { ReactNode, useState, useEffect, useCallback } from "react";
import { AppSidebar } from "./app-sidebar";
import { AppHeader, type HeaderActorInfo } from "./app-header";
import { BreadcrumbProvider } from "./breadcrumb-context";

interface AppShellProps {
  children: ReactNode;
  actor?: HeaderActorInfo | null;
}

const STORAGE_KEY = "cpds:sidebar:collapsed";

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
      <div className="fixed inset-0 flex h-dvh w-full overflow-hidden bg-background">
        <AppSidebar
          actorRole={actor?.role}
          mobileOpen={mobileNavOpen}
          onCloseMobile={() => setMobileNavOpen(false)}
          collapsed={sidebarCollapsed}
          onToggleCollapse={toggleSidebarCollapse}
        />
        <div className="flex flex-1 flex-col overflow-hidden min-w-0">
          <AppHeader
            actor={actor}
            mobileNavOpen={mobileNavOpen}
            onToggleMobileNav={() => setMobileNavOpen((prev) => !prev)}
            collapsed={sidebarCollapsed}
            onToggleCollapse={toggleSidebarCollapse}
          />
          <main className="relative flex-1 overflow-y-auto px-4 pt-3 pb-3 sm:px-6 sm:pt-4 sm:pb-4 scroll-pt-16 bg-background flex flex-col min-h-0">
            <div className="mx-auto max-w-7xl w-full flex-1 flex flex-col min-h-0">{children}</div>
          </main>
        </div>
      </div>
    </BreadcrumbProvider>
  );
}
