import { redirect } from "next/navigation";
import { ShieldAlert } from "lucide-react";
import { getCurrentActor } from "@/server/auth";
import { hasPermission } from "@/domain/authorization";
import { listUsers } from "@/features/users/services/user-service";
import { UserManagementClient } from "@/features/users/components/user-management-client";
import { Alert, AlertTitle, AlertDescription } from "@/components/ui/alert";
import { AdminSubNav } from "@/components/admin/admin-sub-nav";

export const dynamic = "force-dynamic";

export default async function UsersPage() {
  const actor = await getCurrentActor();
  if (!actor) {
    redirect("/login");
  }

  if (!hasPermission(actor.role, "users:manage")) {
    return (
      <Alert
        variant="destructive"
        data-testid="permission-denied"
        className="p-6"
      >
        <ShieldAlert className="size-5 shrink-0" />
        <AlertTitle className="text-sm font-semibold">
          অনুমতি নেই
        </AlertTitle>
        <AlertDescription className="text-xs mt-1">
          ব্যবহারকারী এবং ভূমিকা ব্যবস্থাপনার অনুমতি কেবল অ্যাডমিনের রয়েছে।
        </AlertDescription>
      </Alert>
    );
  }

  const users = await listUsers(actor);

  return (
    <div className="space-y-6">
      <AdminSubNav />

      <div>
        <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-foreground">
          ব্যবহারকারী ও ভূমিকা ব্যবস্থাপনা
        </h2>
        <p className="text-xs sm:text-sm text-muted-foreground mt-1 leading-relaxed">
          অ্যাডমিন, এডিটর ও ভিউয়ার অ্যাকাউন্ট তৈরি, ভূমিকা পরিবর্তন এবং সক্রিয়/নিষ্ক্রিয়করণ।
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
