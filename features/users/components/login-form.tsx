"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { ShieldCheck, AlertCircle, Lock } from "lucide-react";
import { signIn } from "@/lib/auth-client";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
  CardFooter,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Alert, AlertDescription } from "@/components/ui/alert";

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
      setError("অনুগ্রহ করে আপনার ইমেইল এবং পাসওয়ার্ড প্রদান করুন।");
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
      setError("লগইন সার্ভারে সংযোগ করা যায়নি। অনুগ্রহ করে নেটওয়ার্ক সংযোগ যাচাই করে আবার চেষ্টা করুন।");
    } finally {
      setLoading(false);
    }
  }

  return (
    <Card className="w-full max-w-md">
      <CardHeader className="text-center items-center pb-4">
        <div className="mb-2 flex size-12 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-xs">
          <ShieldCheck className="size-6" />
        </div>
        <CardTitle className="text-xl font-bold">
          বিভাগীয় আনসার ডিভিশন — লগইন
        </CardTitle>
        <CardDescription>
          ব্যক্তি তথ্য ব্যবস্থাপনা ও দাপ্তরিক রিপোর্টিং সিস্টেম
        </CardDescription>
      </CardHeader>

      <CardContent className="space-y-4">
        {error && (
          <Alert
            variant="destructive"
            aria-live="assertive"
            id="login-error-alert"
            data-testid="login-error"
          >
            <AlertCircle className="size-4 shrink-0" />
            <AlertDescription className="text-xs font-medium">
              {error}
            </AlertDescription>
          </Alert>
        )}

        <form onSubmit={handleSubmit} className="space-y-4" noValidate>
          <div className="space-y-1.5">
            <Label htmlFor="email">
              ইমেইল ঠিকানা (Email)
            </Label>
            <Input
              id="email"
              name="email"
              type="email"
              autoComplete="email"
              required
              aria-required="true"
              aria-invalid={Boolean(error)}
              aria-describedby={error ? "login-error-alert" : undefined}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="admin@cpds.local"
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="password">
              পাসওয়ার্ড (Password)
            </Label>
            <Input
              id="password"
              name="password"
              type="password"
              autoComplete="current-password"
              required
              aria-required="true"
              aria-invalid={Boolean(error)}
              aria-describedby={error ? "login-error-alert" : undefined}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
            />
          </div>

          <Button
            type="submit"
            size="lg"
            disabled={loading}
            data-testid="login-submit"
            className="w-full mt-2"
          >
            <Lock className="mr-1.5 size-4" />
            {loading ? "যাচাই করা হচ্ছে..." : "লগইন করুন (Sign In)"}
          </Button>
        </form>
      </CardContent>

      <CardFooter className="border-t border-border pt-4 text-center justify-center text-[11px] text-muted-foreground leading-relaxed">
        নিরাপত্তা নীতিমালা অনুযায়ী পাবলিক রেজিস্ট্রেশন বন্ধ রয়েছে। নতুন অ্যাকাউন্ট বা পাসওয়ার্ড পরিবর্তনের জন্য সিস্টেম অ্যাডমিনের সাথে যোগাযোগ করুন।
      </CardFooter>
    </Card>
  );
}
