import { redirect } from "next/navigation";
import { getCurrentActor } from "@/server/auth";

export const dynamic = "force-dynamic";

export default async function RootPage() {
  const actor = await getCurrentActor();
  if (actor) {
    redirect("/dashboard");
  }
  redirect("/login");
}
