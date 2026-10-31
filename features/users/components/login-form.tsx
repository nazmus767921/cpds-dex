"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { ShieldCheck, AlertCircle, Lock } from "lucide-react";
import { signIn } from "@/lib/auth-client";
import { Button } from "@/components/ui/button";

export function LoginForm() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);

    const normalizedEmail = email.trim().toLowerCase();
    if (!normalizedEmail || !password) {
      setError("ইমেইল এবং পাসওয়ার্ড প্রদান করা আবশ্যক।");
      return;
    }

    setLoading(true);
    try {
      const res = await signIn.email({
        email: normalizedEmail,
        password,
      });

      if (res.error) {
        setError(
          res.error.message ||
            "ভুল ইমেইল অথবা পাসওয়ার্ড। অনুগ্রহ করে আবার চেষ্টা করুন।"
        );
        return;
      }

      router.push("/dashboard");
      router.refresh();
    } catch {
      setError("লগইন সার্ভারে সংযোগ করা যায়নি। অনুগ্রহ করে আবার চেষ্টা করুন।");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="w-full max-w-md rounded-xl border border-border bg-card p-7 shadow-sm">
      <div className="mb-6 flex flex-col items-center text-center">
        <div className="mb-3 flex size-12 items-center justify-center rounded-lg bg-primary text-primary-foreground shadow-xs">
          <ShieldCheck className="size-6" />
        </div>
        <h1 className="text-xl font-bold tracking-tight text-foreground">
          বিভাগীয় আনসার ডিভিশন — লগইন
        </h1>
        <p className="mt-1 text-xs text-muted-foreground">
          ব্যক্তি তথ্য ব্যবস্থাপনা ও দাপ্তরিক রিপোর্টিং সিস্টেম
        </p>
      </div>

      {error && (
        <div
          role="alert"
          data-testid="login-error"
          className="mb-4 flex items-start gap-2.5 rounded-lg border border-rose-500/30 bg-rose-500/10 p-3 text-xs text-rose-700 dark:text-rose-300"
        >
          <AlertCircle className="mt-0.5 size-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        <div className="space-y-1.5">
          <label
            htmlFor="email"
            className="block text-xs font-medium text-foreground"
          >
            ইমেইল ঠিকানা (Email)
          </label>
          <input
            id="email"
            name="email"
            type="email"
            autoComplete="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="admin@cpds.local"
            className="flex h-9 w-full rounded-md border border-input bg-background px-3 py-1.5 text-sm text-foreground shadow-2xs transition-colors focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/30 focus-visible:outline-none"
          />
        </div>

        <div className="space-y-1.5">
          <label
            htmlFor="password"
            className="block text-xs font-medium text-foreground"
          >
            পাসওয়ার্ড (Password)
          </label>
          <input
            id="password"
            name="password"
            type="password"
            autoComplete="current-password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="••••••••"
            className="flex h-9 w-full rounded-md border border-input bg-background px-3 py-1.5 text-sm text-foreground shadow-2xs transition-colors focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/30 focus-visible:outline-none"
          />
        </div>

        <Button
          type="submit"
          disabled={loading}
          data-testid="login-submit"
          className="w-full"
        >
          <Lock className="mr-1.5 size-4" />
          {loading ? "যাচাই করা হচ্ছে..." : "লগইন করুন (Sign In)"}
        </Button>
      </form>

      <div className="mt-6 border-t border-border pt-4 text-center text-[11px] text-muted-foreground">
        নিরাপত্তা নীতিমালা অনুযায়ী পাবলিক রেজিস্ট্রেশন বন্ধ রয়েছে। নতুন অ্যাকাউন্ট বা পাসওয়ার্ড পরিবর্তনের জন্য সিস্টেম অ্যাডমিনের সাথে যোগাযোগ করুন।
      </div>
    </div>
  );
}
