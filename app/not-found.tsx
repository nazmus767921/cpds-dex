import Link from "next/link"
import { FileQuestion, ArrowLeft, LayoutDashboard } from "lucide-react"
import { Card, CardContent } from "@/components/ui/card"
import { buttonVariants } from "@/components/ui/button"

export default function RootNotFound() {
  return (
    <div className="flex min-h-[100dvh] items-center justify-center p-4 bg-background">
      <Card className="w-full max-w-md border-border">
        <CardContent className="p-6 sm:p-8 text-center space-y-4">
          <div className="mx-auto flex size-12 items-center justify-center rounded-md bg-muted text-muted-foreground">
            <FileQuestion className="size-6 text-foreground" aria-hidden="true" />
          </div>

          <div className="space-y-1.5">
            <div className="font-mono text-xs font-semibold text-primary">
              ৪০৪ — পৃষ্ঠাটি খুঁজে পাওয়া যায়নি
            </div>
            <h1 className="text-xl font-bold tracking-tight text-foreground">
              কাঙ্ক্ষিত ঠিকানাটি বিদ্যমান নেই
            </h1>
            <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
              আপনি যে ওয়েব ঠিকানা বা নথিতে প্রবেশের চেষ্টা করছেন তা মুছে ফেলা হয়েছে, স্থানান্তরিত হয়েছে অথবা ভুল টাইপ করা হয়েছে।
            </p>
          </div>

          <div className="pt-2 flex flex-col sm:flex-row items-center justify-center gap-2">
            <Link
              href="/dashboard"
              className={buttonVariants({ variant: "default", size: "sm", className: "w-full sm:w-auto gap-1.5" })}
            >
              <LayoutDashboard className="size-3.5" aria-hidden="true" />
              <span>ড্যাশবোর্ডে যান</span>
            </Link>
            <Link
              href="/login"
              className={buttonVariants({ variant: "outline", size: "sm", className: "w-full sm:w-auto gap-1.5" })}
            >
              <ArrowLeft className="size-3.5" aria-hidden="true" />
              <span>লগইন স্ক্রিন</span>
            </Link>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
