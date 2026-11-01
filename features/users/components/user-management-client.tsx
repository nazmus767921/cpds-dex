"use client";

import { FormEvent, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  UserPlus,
  ShieldAlert,
  CheckCircle2,
  UserCheck,
  UserX,
  AlertTriangle,
} from "lucide-react";
import { ROLES, ROLE_LABELS_BN, type Role } from "@/domain/authorization";
import {
  createUserAction,
  setUserActiveStatusAction,
  updateUserRoleAction,
} from "@/features/users/actions/user-actions";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardHeader,
  CardTitle,
  CardContent,
} from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import {
  Table,
  TableHeader,
  TableBody,
  TableHead,
  TableRow,
  TableCell,
} from "@/components/ui/table";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";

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

  // Deactivation confirmation modal state
  const [deactivatingUser, setDeactivatingUser] = useState<ClientUserRow | null>(
    null
  );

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
        message: "ব্যবহারকারীর ভূমিকা সফলভাবে হালনাগাদ করা হয়েছে।",
      });
      router.refresh();
    });
  }

  function executeStatusToggle(userId: string, nextIsActive: boolean) {
    setFeedback(null);
    setDeactivatingUser(null);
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
          : "অ্যাকাউন্টটি নিষ্ক্রিয় করা হয়েছে এবং সমস্ত সক্রিয় সেশন বাতিল করা হয়েছে।",
      });
      router.refresh();
    });
  }

  function handleStatusClick(user: ClientUserRow) {
    if (user.isActive) {
      setDeactivatingUser(user);
    } else {
      executeStatusToggle(user.id, true);
    }
  }

  return (
    <div className="space-y-6">
      {feedback && (
        <Alert
          variant={feedback.type === "success" ? "default" : "destructive"}
          aria-live="polite"
          data-testid="user-management-feedback"
          className={feedback.type === "success" ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-800 dark:text-emerald-300" : ""}
        >
          {feedback.type === "success" ? (
            <CheckCircle2 className="size-4 shrink-0 text-emerald-600" />
          ) : (
            <ShieldAlert className="size-4 shrink-0" />
          )}
          <AlertDescription className="text-xs font-medium">
            {feedback.message}
          </AlertDescription>
        </Alert>
      )}

      {/* Create User Form Card */}
      <Card>
        <CardHeader className="p-5 sm:p-6 pb-4">
          <div className="flex items-center gap-2">
            <UserPlus className="size-4 text-primary" />
            <CardTitle className="text-base">
              নতুন ব্যবহারকারী তৈরি করুন (Create Account)
            </CardTitle>
          </div>
        </CardHeader>
        <CardContent className="p-5 sm:p-6 pt-0">
          <form
            onSubmit={handleCreateUser}
            className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5"
          >
            <div className="space-y-1.5">
              <Label htmlFor="new-user-name">
                পূর্ণ নাম (Full Name)
              </Label>
              <Input
                id="new-user-name"
                type="text"
                required
                aria-required="true"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="মোঃ রফিকুল ইসলাম"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="new-user-email">
                ইমেইল (Email)
              </Label>
              <Input
                id="new-user-email"
                type="email"
                required
                aria-required="true"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="editor@cpds.local"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="new-user-password">
                প্রাথমিক পাসওয়ার্ড (কমপক্ষে ৮ অক্ষর)
              </Label>
              <Input
                id="new-user-password"
                type="password"
                required
                aria-required="true"
                minLength={8}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="new-user-role">
                ভূমিকা (Role)
              </Label>
              <select
                id="new-user-role"
                value={role}
                onChange={(e) => setRole(e.target.value as Role)}
                className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-base sm:text-sm text-foreground shadow-2xs transition-colors focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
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
                className="h-10 w-full"
              >
                <UserPlus className="mr-1.5 size-4" />
                তৈরি করুন
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      {/* Users Table Card */}
      <Card>
        <CardHeader className="border-b border-border p-5 sm:p-6 py-4">
          <CardTitle className="text-base">
            নিবন্ধিত ব্যবহারকারী তালিকা ({users.length})
          </CardTitle>
        </CardHeader>

        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow className="bg-muted/40 text-xs">
                <TableHead className="px-5 sm:px-6 py-3 font-medium text-muted-foreground">নাম</TableHead>
                <TableHead className="px-5 sm:px-6 py-3 font-medium text-muted-foreground">ইমেইল</TableHead>
                <TableHead className="px-5 sm:px-6 py-3 font-medium text-muted-foreground">ভূমিকা (Role)</TableHead>
                <TableHead className="px-5 sm:px-6 py-3 font-medium text-muted-foreground">অবস্থা (Status)</TableHead>
                <TableHead className="px-5 sm:px-6 py-3 font-medium text-right text-muted-foreground">কার্যক্রম</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {users.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={5} className="p-4 text-center">
                    <EmptyState
                      title="কোনো ব্যবহারকারী পাওয়া যায়নি"
                      description="ওপরের ফর্ম ব্যবহার করে নতুন ব্যবহারকারী তৈরি করুন।"
                      className="border-0 shadow-none py-8"
                    />
                  </TableCell>
                </TableRow>
              ) : (
                users.map((u) => {
                const isSelf = u.id === currentActorId;
                return (
                  <TableRow key={u.id}>
                    <TableCell className="px-5 sm:px-6 py-3.5 font-medium text-foreground">
                      <div className="flex items-center gap-2">
                        <span>{u.name}</span>
                        {isSelf && (
                          <Badge variant="secondary" className="px-1.5 py-0 text-[10px] text-primary bg-primary/10">
                            আপনি
                          </Badge>
                        )}
                      </div>
                    </TableCell>
                    <TableCell className="px-5 sm:px-6 py-3.5 font-mono text-xs text-muted-foreground">
                      {u.email}
                    </TableCell>
                    <TableCell className="px-5 sm:px-6 py-3.5">
                      <select
                        aria-label={`ব্যবহারকারী ${u.name} এর ভূমিকা পরিবর্তন করুন`}
                        value={u.role}
                        disabled={isPending || isSelf}
                        onChange={(e) =>
                          handleRoleChange(u.id, e.target.value as Role)
                        }
                        className="h-8 rounded-md border border-input bg-background px-2.5 text-xs font-medium transition-colors focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none disabled:opacity-50"
                      >
                        {ROLES.map((r) => (
                          <option key={r} value={r}>
                            {ROLE_LABELS_BN[r]} ({r})
                          </option>
                        ))}
                      </select>
                    </TableCell>
                    <TableCell className="px-5 sm:px-6 py-3.5">
                      {u.isActive ? (
                        <Badge variant="success">
                          <UserCheck className="size-3" />
                          সক্রিয়
                        </Badge>
                      ) : (
                        <Badge variant="destructive">
                          <UserX className="size-3" />
                          নিষ্ক্রিয়
                        </Badge>
                      )}
                    </TableCell>
                    <TableCell className="px-5 sm:px-6 py-3.5 text-right">
                      <Button
                        variant={u.isActive ? "outline" : "default"}
                        size="xs"
                        disabled={isPending || isSelf}
                        onClick={() => handleStatusClick(u)}
                        aria-label={
                          u.isActive
                            ? `${u.name} অ্যাকাউন্ট নিষ্ক্রিয় করুন`
                            : `${u.name} অ্যাকাউন্ট সক্রিয় করুন`
                        }
                        className={
                          u.isActive
                            ? "hover:border-destructive hover:text-destructive"
                            : ""
                        }
                      >
                        {u.isActive ? "নিষ্ক্রিয় করুন" : "সক্রিয় করুন"}
                      </Button>
                    </TableCell>
                  </TableRow>
                );
              }))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* Destructive Action Confirmation Dialog */}
      <Dialog
        open={Boolean(deactivatingUser)}
        onOpenChange={(open) => {
          if (!open) setDeactivatingUser(null);
        }}
      >
        {deactivatingUser && (
          <DialogContent>
            <DialogHeader>
              <div className="flex items-center gap-3">
                <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-destructive/10 text-destructive">
                  <AlertTriangle className="size-5" />
                </div>
                <div className="text-left">
                  <DialogTitle>
                    অ্যাকাউন্ট নিষ্ক্রিয়করণ নিশ্চিতকরণ
                  </DialogTitle>
                  <DialogDescription className="mt-1">
                    আপনি কি নিশ্চিত যে আপনি <span className="font-semibold text-foreground">{deactivatingUser.name}</span> ({deactivatingUser.email}) এর অ্যাকাউন্ট নিষ্ক্রিয় করতে চান?
                  </DialogDescription>
                </div>
              </div>
            </DialogHeader>

            <div className="rounded-lg bg-muted/50 p-3 text-xs text-muted-foreground leading-relaxed">
              নিষ্ক্রিয়করণের ফলে এই ব্যবহারকারীর সমস্ত বর্তমান সক্রিয় লগইন সেশন বাতিল হবে এবং তিনি আর সিস্টেমে প্রবেশ করতে পারবেন না।
            </div>

            <DialogFooter className="gap-2 sm:gap-0">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setDeactivatingUser(null)}
                disabled={isPending}
              >
                বাতিল করুন
              </Button>
              <Button
                variant="destructive"
                size="sm"
                onClick={() => executeStatusToggle(deactivatingUser.id, false)}
                disabled={isPending}
              >
                নিষ্ক্রিয় নিশ্চিত করুন
              </Button>
            </DialogFooter>
          </DialogContent>
        )}
      </Dialog>
    </div>
  );
}
