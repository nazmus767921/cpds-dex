import { redirect } from "next/navigation";
import { ShieldAlert } from "lucide-react";
import { getCurrentActor } from "@/server/auth";
import { hasPermission } from "@/domain/authorization";
import { listUsers } from "@/features/users/services/user-service";
import { UserManagementClient } from "@/features/users/components/user-management-client";

export const dynamic = "force-dynamic";

export default async function UsersPage() {
  const actor = await getCurrentActor();
  if (!actor) {
    redirect("/login");
  }

  if (!hasPermission(actor.role, "users:manage")) {
    return (
      <div
        role="alert"
        data-testid="permission-denied"
        className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-6 text-sm text-rose-700 dark:text-rose-300"
      >
        <div className="flex items-center gap-2 font-semibold">
          <ShieldAlert className="size-5" />
          <span>অনুমতি নেই (Access Denied — 403)</span>
        </div>
        <p className="mt-1 text-xs">
          ব্যবহারকারী এবং ভূমিকা ব্যবস্থাপনার অনুমতি কেবল অ্যাডমিনের রয়েছে।
        </p>
      </div>
    );
  }

  const users = await listUsers(actor);

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold tracking-tight text-foreground">
          ব্যবহারকারী ও ভূমিকা ব্যবস্থাপনা (User & Role Management)
        </h2>
        <p className="text-sm text-muted-foreground">
          অ্যাডমিন, এডিটর ও ভিউয়ার অ্যাকাউন্ট তৈরি, ভূমিকা পরিবর্তন এবং নিষ্ক্রিয়করণ।
        </p>
      </div>

      <UserManagementClient
        currentActorId={actor.id}
        users={users.map((u) => ({
          id: u.id,
          name: u.name,
          email: u.email,
          role: u.role,
          isActive: u.isActive,
          createdAtIso: u.createdAt.toISOString(),
        }))}
      />
    </div>
  );
}
