"use client";

import { FormEvent, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  UserPlus,
  ShieldAlert,
  CheckCircle2,
  UserCheck,
  UserX,
} from "lucide-react";
import { ROLES, ROLE_LABELS_BN, type Role } from "@/domain/authorization";
import {
  createUserAction,
  setUserActiveStatusAction,
  updateUserRoleAction,
} from "@/features/users/actions/user-actions";
import { Button } from "@/components/ui/button";

export interface ClientUserRow {
  id: string;
  name: string;
  email: string;
  role: Role;
  isActive: boolean;
  createdAtIso: string;
}

export function UserManagementClient({
  users,
  currentActorId,
}: {
  users: ClientUserRow[];
  currentActorId: string;
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<Role>("editor");

  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);

  function handleCreateUser(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setFeedback(null);

    startTransition(async () => {
      const result = await createUserAction({
        name,
        email,
        password,
        role,
      });

      if (!result.ok) {
        setFeedback({
          type: "error",
          message: result.error ?? "অ্যাকাউন্ট তৈরি করা যায়নি।",
        });
        return;
      }

      setName("");
      setEmail("");
      setPassword("");
      setRole("editor");
      setFeedback({
        type: "success",
        message: "নতুন ব্যবহারকারী সফলভাবে তৈরি করা হয়েছে এবং অডিট লগে রেকর্ড হয়েছে।",
      });
      router.refresh();
    });
  }

  function handleRoleChange(userId: string, nextRole: Role) {
    setFeedback(null);
    startTransition(async () => {
      const result = await updateUserRoleAction({ userId, role: nextRole });
      if (!result.ok) {
        setFeedback({
          type: "error",
          message: result.error ?? "ভূমিকা পরিবর্তন করা যায়নি।",
        });
        return;
      }
      setFeedback({
        type: "success",
        message: "ব্যবহারকারীর ভূমিকা হালনাগাদ করা হয়েছে।",
      });
      router.refresh();
    });
  }

  function handleToggleStatus(userId: string, nextIsActive: boolean) {
    setFeedback(null);
    startTransition(async () => {
      const result = await setUserActiveStatusAction({
        userId,
        isActive: nextIsActive,
      });
      if (!result.ok) {
        setFeedback({
          type: "error",
          message: result.error ?? "স্ট্যাটাস পরিবর্তন করা যায়নি।",
        });
        return;
      }
      setFeedback({
        type: "success",
        message: nextIsActive
          ? "অ্যাকাউন্টটি পুনরায় সক্রিয় করা হয়েছে।"
          : "অ্যাকাউন্টটি নিষ্ক্রিয় করা হয়েছে এবং সক্রিয় সেশন বাতিল হয়েছে।",
      });
      router.refresh();
    });
  }

  return (
    <div className="space-y-6">
      {feedback && (
        <div
          role="alert"
          data-testid="user-management-feedback"
          className={`flex items-center gap-2.5 rounded-lg border p-3.5 text-xs ${
            feedback.type === "success"
              ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
              : "border-rose-500/30 bg-rose-500/10 text-rose-700 dark:text-rose-300"
          }`}
        >
          {feedback.type === "success" ? (
            <CheckCircle2 className="size-4 shrink-0" />
          ) : (
            <ShieldAlert className="size-4 shrink-0" />
          )}
          <span>{feedback.message}</span>
        </div>
      )}

      {/* Create User Form */}
      <div className="rounded-xl border border-border bg-card p-6">
        <div className="mb-4 flex items-center gap-2">
          <UserPlus className="size-4 text-primary" />
          <h3 className="text-base font-semibold text-foreground">
            নতুন ব্যবহারকারী তৈরি করুন (Create Account)
          </h3>
        </div>

        <form
          onSubmit={handleCreateUser}
          className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5"
        >
          <div className="space-y-1">
            <label
              htmlFor="new-user-name"
              className="block text-xs font-medium text-foreground"
            >
              পূর্ণ নাম (Full Name)
            </label>
            <input
              id="new-user-name"
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="মোঃ রফিকুল ইসলাম"
              className="flex h-9 w-full rounded-md border border-input bg-background px-3 py-1 text-sm"
            />
          </div>

          <div className="space-y-1">
            <label
              htmlFor="new-user-email"
              className="block text-xs font-medium text-foreground"
            >
              ইমেইল (Email)
            </label>
            <input
              id="new-user-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="editor@cpds.local"
              className="flex h-9 w-full rounded-md border border-input bg-background px-3 py-1 text-sm"
            />
          </div>

          <div className="space-y-1">
            <label
              htmlFor="new-user-password"
              className="block text-xs font-medium text-foreground"
            >
              প্রাথমিক পাসওয়ার্ড (কমপক্ষে ৮ অক্ষর)
            </label>
            <input
              id="new-user-password"
              type="password"
              required
              minLength={8}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="flex h-9 w-full rounded-md border border-input bg-background px-3 py-1 text-sm"
            />
          </div>

          <div className="space-y-1">
            <label
              htmlFor="new-user-role"
              className="block text-xs font-medium text-foreground"
            >
              ভূমিকা (Role)
            </label>
            <select
              id="new-user-role"
              value={role}
              onChange={(e) => setRole(e.target.value as Role)}
              className="flex h-9 w-full rounded-md border border-input bg-background px-3 py-1 text-sm"
            >
              {ROLES.map((r) => (
                <option key={r} value={r}>
                  {ROLE_LABELS_BN[r]} ({r})
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-end">
            <Button
              type="submit"
              disabled={isPending}
              data-testid="create-user-submit"
              className="h-9 w-full"
            >
              <UserPlus className="mr-1.5 size-4" />
              তৈরি করুন
            </Button>
          </div>
        </form>
      </div>

      {/* Users Table */}
      <div className="overflow-hidden rounded-xl border border-border bg-card">
        <div className="border-b border-border px-6 py-4">
          <h3 className="text-base font-semibold text-foreground">
            নিবন্ধিত ব্যবহারকারী তালিকা ({users.length})
          </h3>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-border bg-muted/40 text-xs text-muted-foreground">
              <tr>
                <th className="px-6 py-3 font-medium">নাম</th>
                <th className="px-6 py-3 font-medium">ইমেইল</th>
                <th className="px-6 py-3 font-medium">ভূমিকা (Role)</th>
                <th className="px-6 py-3 font-medium">অবস্থা (Status)</th>
                <th className="px-6 py-3 font-medium text-right">কার্যক্রম</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {users.map((u) => {
                const isSelf = u.id === currentActorId;
                return (
                  <tr key={u.id} className="hover:bg-muted/20">
                    <td className="px-6 py-3.5 font-medium text-foreground">
                      {u.name}
                      {isSelf && (
                        <span className="ml-2 rounded bg-primary/10 px-1.5 py-0.5 text-[10px] font-semibold text-primary">
                          আপনি
                        </span>
                      )}
                    </td>
                    <td className="px-6 py-3.5 font-mono text-xs text-muted-foreground">
                      {u.email}
                    </td>
                    <td className="px-6 py-3.5">
                      <select
                        aria-label={`Change role for ${u.email}`}
                        value={u.role}
                        disabled={isPending || isSelf}
                        onChange={(e) =>
                          handleRoleChange(u.id, e.target.value as Role)
                        }
                        className="h-8 rounded-md border border-input bg-background px-2.5 text-xs font-medium disabled:opacity-50"
                      >
                        {ROLES.map((r) => (
                          <option key={r} value={r}>
                            {ROLE_LABELS_BN[r]} ({r})
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="px-6 py-3.5">
                      {u.isActive ? (
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/10 px-2.5 py-0.5 text-xs font-medium text-emerald-700 dark:text-emerald-300">
                          <UserCheck className="size-3" />
                          সক্রিয়
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-rose-500/10 px-2.5 py-0.5 text-xs font-medium text-rose-700 dark:text-rose-300">
                          <UserX className="size-3" />
                          নিষ্ক্রিয়
                        </span>
                      )}
                    </td>
                    <td className="px-6 py-3.5 text-right">
                      <Button
                        variant="outline"
                        size="sm"
                        disabled={isPending || isSelf}
                        onClick={() => handleToggleStatus(u.id, !u.isActive)}
                        className="h-7 text-xs"
                      >
                        {u.isActive ? "নিষ্ক্রিয় করুন" : "সক্রিয় করুন"}
                      </Button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
