import { ReactNode } from "react";
import { redirect } from "next/navigation";
import { AppShell } from "@/components/layout/app-shell";
import { getCurrentActor } from "@/server/auth";

export const dynamic = "force-dynamic";

export default async function DashboardLayout({
  children,
}: {
  children: ReactNode;
}) {
  const actor = await getCurrentActor();
  if (!actor) {
    redirect("/login");
  }

  return <AppShell actor={actor}>{children}</AppShell>;
}
