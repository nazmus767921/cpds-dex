import { Suspense } from "react";
import type { Metadata } from "next";
import { Geist, Geist_Mono, Noto_Sans_Bengali } from "next/font/google";

import "./globals.css";
import { ThemeProvider } from "@/components/theme-provider";
import { MotionProvider } from "@/components/motion-provider";
import { LanguageProvider } from "@/lib/i18n";
import { TooltipProvider } from "@/components/ui/tooltip";
import { Toaster } from "@/components/ui/sonner";
import { DesktopDownloadListener } from "@/components/layout/download-toast-listener";
import { DesktopUpdateListener } from "@/components/layout/desktop-update-listener";
import { GlobalFileDropzone } from "@/components/layout/global-file-dropzone";
import { ReportPrintPreviewDialog } from "@/features/reports/components/report-print-preview-dialog";
import { cn } from "@/lib/utils";

async function DevAgentation() {
  if (process.env.NODE_ENV !== "development") return null;
  const { Agentation } = await import("agentation");
  return <Agentation endpoint="http://localhost:3000" />;
}

const geistSans = Geist({
  subsets: ["latin"],
  variable: "--font-geist-sans",
});

const notoBengali = Noto_Sans_Bengali({
  subsets: ["bengali"],
  variable: "--font-noto-bengali",
  weight: ["400", "500", "600", "700"],
});

const geistMono = Geist_Mono({
  subsets: ["latin"],
  variable: "--font-geist-mono",
});

export const metadata: Metadata = {
  title: {
    default: "CPDS DEX — চন্দ্রপাড়া পাক দরবার শরীফ",
    template: "%s | CPDS DEX",
  },
  description: "চন্দ্রপাড়া পাক দরবার শরীফ (CPDS DEX) — আনসার রেকর্ড ও রিপোর্টিং সিস্টেম",
  icons: {
    icon: [
      { url: "/favicon.ico", sizes: "any" },
      { url: "/logo-64.png", type: "image/png", sizes: "64x64" },
      { url: "/logo.png", type: "image/png", sizes: "512x512" },
    ],
    apple: [
      { url: "/logo.png", sizes: "180x180", type: "image/png" },
    ],
    shortcut: ["/favicon.ico"],
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="bn"
      suppressHydrationWarning
      className={cn(
        "antialiased font-sans",
        geistSans.variable,
        notoBengali.variable,
        geistMono.variable
      )}
    >
      <body>
        <ThemeProvider>
          <LanguageProvider>
            <MotionProvider>
              <TooltipProvider>
                {children}
                <DesktopDownloadListener />
                <DesktopUpdateListener />
                <ReportPrintPreviewDialog />
                <Suspense fallback={null}>
                  <GlobalFileDropzone />
                </Suspense>
                <Toaster position="bottom-right" />
              </TooltipProvider>
            </MotionProvider>
          </LanguageProvider>
        </ThemeProvider>
        {process.env.NODE_ENV === "development" && (
          <Suspense fallback={null}>
            <DevAgentation />
          </Suspense>
        )}
      </body>
    </html>
  );
}
