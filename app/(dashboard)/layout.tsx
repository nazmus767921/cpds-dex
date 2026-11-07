import { ReactNode } from "react";
import { AppShell } from "@/components/layout/app-shell";
import { getCurrentActor } from "@/server/auth";

export default async function DashboardLayout({
  children,
}: {
  children: ReactNode;
}) {
  const actor = await getCurrentActor();
  return <AppShell actor={actor}>{children}</AppShell>;
}
