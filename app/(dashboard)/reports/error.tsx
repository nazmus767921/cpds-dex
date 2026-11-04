"use client"

import { useEffect } from "react"
import Link from "next/link"
import { AlertTriangle, RefreshCw, FileText, LayoutDashboard } from "lucide-react"
import { Card, CardContent } from "@/components/ui/card"
import { Button, buttonVariants } from "@/components/ui/button"

export default function ReportsError({
  error,
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  useEffect(() => {
    console.error("Reports section error:", error)
  }, [error])

  return (
    <div className="flex-1 flex items-center justify-center min-h-[60vh] p-4">
      <Card className="w-full max-w-lg border-border">
        <CardContent className="p-6 sm:p-8 text-center space-y-4">
          <div className="mx-auto flex size-12 items-center justify-center rounded-md bg-destructive/10 text-destructive">
            <AlertTriangle className="size-6" aria-hidden="true" />
          </div>

          <div className="space-y-1.5">
            <div className="font-mono text-xs font-semibold text-destructive">
              রিপোর্ট প্রসেসিং ত্রুটি
            </div>
            <h1 className="text-lg sm:text-xl font-bold tracking-tight text-foreground">
              প্রতিবেদন প্রস্তুত করা যায়নি
            </h1>
            <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
              সদস্য বা গ্রুপের তথ্য সংকলন অথবা প্রতিবেদন জেনারেট করার সময় সাময়িক ত্রুটি দেখা দিয়েছে।
            </p>
          </div>

          {error.digest && (
            <div className="rounded border border-border bg-muted/40 px-3 py-1.5 font-mono text-[11px] text-muted-foreground select-all text-left">
              <span className="font-semibold text-foreground">Digest:</span> {error.digest}
            </div>
          )}

          <div className="pt-2 flex flex-col sm:flex-row items-center justify-center gap-2">
            <Button
              onClick={() => reset()}
              size="sm"
              className="w-full sm:w-auto gap-1.5"
            >
              <RefreshCw className="size-3.5" aria-hidden="true" />
              <span>পুনরায় তৈরি করুন</span>
            </Button>
            <Link
              href="/reports"
              className={buttonVariants({ variant: "outline", size: "sm", className: "w-full sm:w-auto gap-1.5" })}
            >
              <FileText className="size-3.5" aria-hidden="true" />
              <span>রিপোর্ট সেন্টার</span>
            </Link>
            <Link
              href="/dashboard"
              className={buttonVariants({ variant: "ghost", size: "sm", className: "w-full sm:w-auto gap-1.5" })}
            >
              <LayoutDashboard className="size-3.5" aria-hidden="true" />
              <span>ড্যাশবোর্ড</span>
            </Link>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
