"use client"

import { useEffect } from "react"
import { AlertTriangle, RefreshCw } from "lucide-react"

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  useEffect(() => {
    console.error("Global uncaught application error:", error)
  }, [error])

  return (
    <html lang="bn">
      <body className="min-h-screen bg-background font-sans text-foreground antialiased flex items-center justify-center p-4">
        <main className="w-full max-w-md rounded-lg border border-border bg-card p-6 text-center space-y-4">
          <div className="mx-auto flex size-12 items-center justify-center rounded-md bg-destructive/10 text-destructive">
            <AlertTriangle className="size-6" aria-hidden="true" />
          </div>

          <div className="space-y-1.5">
            <h1 className="text-lg font-bold tracking-tight text-foreground">
              সিস্টেমে অনাকাঙ্ক্ষিত ত্রুটি দেখা দিয়েছে
            </h1>
            <p className="text-xs text-muted-foreground leading-relaxed">
              অ্যাপ্লিকেশনের মূল স্তর লোড করার সময় একটি সিস্টেম ত্রুটি ঘটেছে। অনুগ্রহ করে পুনরায় চেষ্টা করুন অথবা সিস্টেম প্রশাসকের সাথে যোগাযোগ করুন।
            </p>
          </div>

          {error.digest && (
            <div className="rounded border border-border bg-muted/40 px-3 py-1.5 font-mono text-[11px] text-muted-foreground select-all">
              ত্রুটি শনাক্তকারী (Digest): {error.digest}
            </div>
          )}

          <div className="pt-2 flex flex-col sm:flex-row items-center justify-center gap-2">
            <button
              type="button"
              onClick={() => reset()}
              className="inline-flex h-9 w-full sm:w-auto items-center justify-center gap-1.5 rounded-md bg-primary px-4 text-xs font-semibold text-primary-foreground shadow-xs hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
            >
              <RefreshCw className="size-3.5" aria-hidden="true" />
              <span>পুনরায় চেষ্টা করুন</span>
            </button>
            <button
              type="button"
              onClick={() => {
                if (typeof window !== "undefined") {
                  window.location.href = "/dashboard"
                }
              }}
              className="inline-flex h-9 w-full sm:w-auto items-center justify-center rounded-md border border-border bg-background px-4 text-xs font-semibold text-foreground shadow-xs hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
            >
              ড্যাশবোর্ডে ফিরুন
            </button>
          </div>
        </main>
      </body>
    </html>
  )
}
