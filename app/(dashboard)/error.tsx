"use client"

import { useEffect } from "react"
import Link from "next/link"
import { AlertCircle, RefreshCw, LayoutDashboard } from "lucide-react"
import { Card, CardContent } from "@/components/ui/card"
import { Button, buttonVariants } from "@/components/ui/button"

export default function DashboardError({
  error,
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  useEffect(() => {
    console.error("Dashboard error caught by boundary:", error)
  }, [error])

  const isAuthError =
    error.message?.includes("Authentication") ||
    error.message?.includes("অনুমতি নেই") ||
    error.message?.includes("FORBIDDEN")

  return (
    <div className="flex-1 flex items-center justify-center min-h-[60vh] p-4">
      <Card className="w-full max-w-lg border-border">
        <CardContent className="p-6 sm:p-8 text-center space-y-4">
          <div className="mx-auto flex size-12 items-center justify-center rounded-md bg-destructive/10 text-destructive">
            <AlertCircle className="size-6" aria-hidden="true" />
          </div>

          <div className="space-y-1.5">
            <div className="font-mono text-xs font-semibold text-destructive">
              ত্রুটি সংকেত (System Error)
            </div>
            <h1 className="text-lg sm:text-xl font-bold tracking-tight text-foreground">
              {isAuthError
                ? "অনুমতি সংক্রান্ত সীমাবদ্ধতা দেখা দিয়েছে"
                : "পৃষ্ঠাটি লোড করতে ত্রুটি হয়েছে"}
            </h1>
            <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
              {isAuthError
                ? "আপনার অ্যাকাউন্টে এই কার্যক্রম বা পৃষ্ঠার জন্য প্রয়োজনীয় অনুমতি নাও থাকতে পারে। অনুগ্রহ করে অ্যাডমিনের সাথে যোগাযোগ করুন।"
                : "তথ্য প্রক্রিয়াকরণ বা ডাটাবেজ যোগাযোগের সময় একটি প্রযুক্তিগত ত্রুটি ঘটেছে। অনুগ্রহ করে আবার চেষ্টা করুন।"}
            </p>
          </div>

          {error.digest && (
            <div className="rounded border border-border bg-muted/40 px-3 py-1.5 font-mono text-[11px] text-muted-foreground select-all text-left">
              <span className="font-semibold text-foreground">Error Digest:</span> {error.digest}
            </div>
          )}

          <div className="pt-2 flex flex-col sm:flex-row items-center justify-center gap-2">
            <Button
              onClick={() => reset()}
              size="sm"
              className="w-full sm:w-auto gap-1.5"
            >
              <RefreshCw className="size-3.5" aria-hidden="true" />
              <span>পুনরায় চেষ্টা করুন</span>
            </Button>
            <Link
              href="/dashboard"
              className={buttonVariants({ variant: "outline", size: "sm", className: "w-full sm:w-auto gap-1.5" })}
            >
              <LayoutDashboard className="size-3.5" aria-hidden="true" />
              <span>মূল ড্যাশবোর্ড</span>
            </Link>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
