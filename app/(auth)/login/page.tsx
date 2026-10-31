import { redirect } from "next/navigation";
import { getCurrentActor } from "@/server/auth";
import { LoginForm } from "@/features/users/components/login-form";

export const dynamic = "force-dynamic";

export default async function LoginPage() {
  const actor = await getCurrentActor();
  if (actor) {
    redirect("/dashboard");
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-background p-4">
      <LoginForm />
    </div>
  );
}
