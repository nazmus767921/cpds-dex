"use client";

import { ReactNode, useState } from "react";
import { AppSidebar } from "./app-sidebar";
import { AppHeader, type HeaderActorInfo } from "./app-header";

interface AppShellProps {
  children: ReactNode;
  actor?: HeaderActorInfo | null;
}

export function AppShell({ children, actor }: AppShellProps) {
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  return (
    <div className="flex h-screen w-full overflow-hidden bg-background">
      <AppSidebar
        actorRole={actor?.role}
        mobileOpen={mobileNavOpen}
        onCloseMobile={() => setMobileNavOpen(false)}
      />
      <div className="flex flex-1 flex-col overflow-hidden min-w-0">
        <AppHeader
          actor={actor}
          mobileNavOpen={mobileNavOpen}
          onToggleMobileNav={() => setMobileNavOpen((prev) => !prev)}
        />
        <main className="flex-1 overflow-y-auto p-4 sm:p-6 scroll-pt-16">
          <div className="mx-auto max-w-7xl w-full">{children}</div>
        </main>
      </div>
    </div>
  );
}
