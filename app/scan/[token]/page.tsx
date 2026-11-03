import { notFound } from "next/navigation";
import {
  normalizeTokenInput,
  resolveScannerSessionByTokenAsync,
} from "@/server/scanner/scanner-session-store";
import { MobileCompanionScanner } from "@/features/groups/components/mobile-companion-scanner";
import { Card, CardContent } from "@/components/ui/card";
import { AlertCircle } from "lucide-react";
import type { Metadata } from "next";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "মোবাইল বারকোড স্ক্যানার | CPDS",
  description: "গ্রুপের সদস্যদের আইডি বারকোড স্ক্যান করার ওয়্যারলেস মোবাইল ইন্টারফেস",
};

export default async function ScanPage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token: rawToken } = await params;
  if (!rawToken) {
    notFound();
  }

  const token = normalizeTokenInput(rawToken);
  const session = await resolveScannerSessionByTokenAsync(token);

  if (!session) {
    return (
      <div className="flex min-h-[100dvh] items-center justify-center p-4 bg-background">
        <Card className="w-full max-w-sm border-border">
          <CardContent className="p-6 text-center space-y-3">
            <div className="size-12 rounded-full bg-destructive/15 text-destructive flex items-center justify-center mx-auto">
              <AlertCircle className="size-6" />
            </div>
            <h1 className="text-base font-bold text-foreground">
              স্ক্যানার সেশনের মেয়াদ শেষ বা অবৈধ
            </h1>
            <p className="text-xs text-muted-foreground leading-relaxed">
              পিসির গ্রুপ ড্যাশবোর্ড থেকে “মোবাইল স্ক্যানার” অপশনটিতে গিয়ে পুনরায় নতুন QR কোডটি স্ক্যান করুন।
            </p>
          </CardContent>
        </Card>
      </div>
    );
  }

  return <MobileCompanionScanner token={token} initialSession={session} />;
}
