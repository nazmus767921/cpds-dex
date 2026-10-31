import { ReactNode } from "react";
import { AppSidebar } from "./app-sidebar";
import { AppHeader, type HeaderActorInfo } from "./app-header";

interface AppShellProps {
  children: ReactNode;
  actor?: HeaderActorInfo | null;
}

export function AppShell({ children, actor }: AppShellProps) {
  return (
    <div className="flex h-screen w-full overflow-hidden bg-background">
      <AppSidebar actorRole={actor?.role} />
      <div className="flex flex-1 flex-col overflow-hidden">
        <AppHeader actor={actor} />
        <main className="flex-1 overflow-y-auto p-6">
          <div className="mx-auto max-w-7xl">{children}</div>
        </main>
      </div>
    </div>
  );
}
