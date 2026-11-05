import Link from "next/link";
import { FileQuestion, LayoutDashboard } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { buttonVariants } from "@/components/ui/button";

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
              আপনি যে পৃষ্ঠায় প্রবেশের চেষ্টা করছেন তা মুছে ফেলা হয়েছে বা স্থানান্তরিত হয়েছে।
            </p>
          </div>

          <div className="pt-2 flex items-center justify-center">
            <Link
              href="/dashboard"
              className={buttonVariants({
                variant: "default",
                size: "sm",
                className: "w-full sm:w-auto gap-1.5",
              })}
            >
              <LayoutDashboard className="size-3.5" aria-hidden="true" />
              <span>হোমে ফিরে যান</span>
            </Link>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
