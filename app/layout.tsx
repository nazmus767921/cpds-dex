import type { Metadata } from "next";
import { Geist, Geist_Mono, Hind_Siliguri } from "next/font/google"

import "./globals.css"
import { ThemeProvider } from "@/components/theme-provider"
import { LanguageProvider } from "@/lib/i18n"
import { TooltipProvider } from "@/components/ui/tooltip"
import { Toaster } from "@/components/ui/sonner"
import { DesktopDownloadListener } from "@/components/layout/download-toast-listener"
import { GlobalFileDropzone } from "@/components/layout/global-file-dropzone"
import { cn } from "@/lib/utils";
import { Agentation } from "agentation";

const geistSans = Geist({
  subsets: ["latin"],
  variable: "--font-geist-sans",
})

const geistHeading = Geist({
  subsets: ["latin"],
  variable: "--font-geist-heading",
})

const hindSiliguri = Hind_Siliguri({
  subsets: ["bengali"],
  variable: "--font-hind-siliguri",
  weight: ["400", "500", "600", "700"],
})

const fontMono = Geist_Mono({
  subsets: ["latin"],
  variable: "--font-mono",
})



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
  children: React.ReactNode
}>) {
  return (
    <html
      lang="bn"
      suppressHydrationWarning
      className={cn("antialiased", fontMono.variable, "font-sans", geistSans.variable, hindSiliguri.variable, geistHeading.variable)}
    >
      <body>
        <ThemeProvider>
          <LanguageProvider>
            <TooltipProvider>
              {children}
              <DesktopDownloadListener />
              <GlobalFileDropzone />
              <Toaster richColors position="top-right" />
            </TooltipProvider>
          </LanguageProvider>
        </ThemeProvider>
        {process.env.NODE_ENV === "development" && <Agentation endpoint="http://localhost:3000" />}
      </body>
    </html>
  )
}
