import { AppShell } from "@/components/layout/app-shell";
import { checkDatabaseHealth } from "@/server/db";
import {
  FileText,
  CheckCircle2,
  AlertCircle,
  Database,
  Layers,
  Shield,
  ArrowRight,
} from "lucide-react";
import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const dbHealth = await checkDatabaseHealth();

  const contextDocs = [
    { name: "project-overview.md", desc: "পণ্য সংজ্ঞা, ভূমিকা ও নিয়মাবলী", exists: true },
    { name: "architecture.md", desc: "সিস্টেম আর্কিটেকচার ও ডাটাবেজ মডেল", exists: true },
    { name: "code-standards.md", desc: "কোডিং ও টাইপস্ক্রিপ্ট মানদণ্ড", exists: true },
    { name: "DESIGN.md", desc: "ডিজাইন সিস্টেম ও মুদ্রণ নির্দেশিকা", exists: true },
    { name: "ai-workflow.md", desc: "উন্নয়ন কর্মপ্রবাহ ও কঠোর নিয়মাবলী", exists: true },
    { name: "master-build-phases.md", desc: "পর্যায়ভিত্তিক বাস্তবায়ন রোডম্যাপ", exists: true },
  ];

  const referencePdfs = [
    {
      title: "format.pdf",
      desc: "ফাঁকা স্ট্যান্ডার্ড ও একক গ্রুপ রিপোর্টের রেফারেন্স লেআউট",
      pages: 1,
      rowsPerPage: "১৬ সারির ডাটা কাঠামো (দ্বি-স্তরবিশিষ্ট হেডার)",
    },
    {
      title: "combined-report.pdf",
      desc: "বাস্তব তথ্যসমৃদ্ধ ৩-পাতার সম্মিলিত সাংগঠনিক রিপোর্টের রেফারেন্স",
      pages: 3,
      rowsPerPage: "১৬ সারি/পাতা (মোট ৪৮ জন: উপ-প্রধান, সহকারী উপ-প্রধান, গ্রুপ লিডার, সদস্যবৃন্দ)",
    },
  ];

  return (
    <AppShell>
      <div className="space-y-8">
        {/* Banner Section */}
        <div className="rounded-xl border border-border bg-card p-6 shadow-xs">
          <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
            <div className="space-y-1">
              <div className="inline-flex items-center gap-2 rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-400">
                <span className="size-2 rounded-full bg-emerald-500" />
                ফেজ ০ — বেসলাইন সম্পন্ন
              </div>
              <h2 className="text-2xl font-bold tracking-tight text-foreground">
                বিভাগীয় আনসার ডিভিশন — ব্যবস্থাপনা ও রিপোর্টিং প্ল্যাটফর্ম
              </h2>
              <p className="text-sm text-muted-foreground">
                নেক্সট.জেএস ১৬, টাইপস্ক্রিপ্ট স্ট্রিক্ট মোড, টেইলউইন্ড সিএসএস ভি৪, ড্রিজল ওআরএম এবং পোস্টগ্রেস্কুয়েল ভিত্তি।
              </p>
            </div>
            <div className="flex items-center gap-3">
              <Link
                href="/api/health"
                target="_blank"
                className={buttonVariants({ variant: "outline" })}
              >
                হেলথ এপিআই চেক
              </Link>
              <Link href="#next-phase" className={buttonVariants()}>
                পরবর্তী ধাপ: ফেজ ১
              </Link>
            </div>
          </div>
        </div>

        {/* Database & Environment Status */}
        <div className="grid gap-4 md:grid-cols-3">
          <div className="rounded-lg border border-border bg-card p-5">
            <div className="flex items-center justify-between pb-2">
              <span className="text-sm font-medium text-muted-foreground">ডাটাবেজ সংযোগ</span>
              <Database className="size-4 text-primary" />
            </div>
            <div className="mt-2 flex items-center gap-2">
              {dbHealth.connected ? (
                <>
                  <CheckCircle2 className="size-5 text-emerald-600" />
                  <span className="text-lg font-bold text-foreground">সক্রিয় ({dbHealth.latencyMs}ms)</span>
                </>
              ) : (
                <>
                  <AlertCircle className="size-5 text-amber-600" />
                  <span className="text-lg font-bold text-foreground">লোকাল সেবা অপেক্ষমান</span>
                </>
              )}
            </div>
            <p className="mt-2 text-xs text-muted-foreground">
              {dbHealth.connected
                ? "পোস্টগ্রেস্কুয়েল সংযুক্ত রয়েছে এবং ড্রিজল কোয়েরি কার্যকর।"
                : "ডকার বা লোকাল পোস্টগ্রেস্কুয়েল চালু করে সংযোগ স্থাপন করুন (docker-compose up -d)।"}
            </p>
          </div>

          <div className="rounded-lg border border-border bg-card p-5">
            <div className="flex items-center justify-between pb-2">
              <span className="text-sm font-medium text-muted-foreground">এনভায়রনমেন্ট ভ্যালিডেশন</span>
              <Shield className="size-4 text-primary" />
            </div>
            <div className="mt-2 flex items-center gap-2">
              <CheckCircle2 className="size-5 text-emerald-600" />
              <span className="text-lg font-bold text-foreground">যাচাইকৃত (Zod)</span>
            </div>
            <p className="mt-2 text-xs text-muted-foreground">
              সব এনভায়রনমেন্ট ভেরিয়েবল বিল্ড এবং রানটাইম সীমানায় টাইপ-সেফভাবে যাচাই করা হয়েছে।
            </p>
          </div>

          <div className="rounded-lg border border-border bg-card p-5">
            <div className="flex items-center justify-between pb-2">
              <span className="text-sm font-medium text-muted-foreground">ডিজাইন ও উপাদান</span>
              <Layers className="size-4 text-primary" />
            </div>
            <div className="mt-2 flex items-center gap-2">
              <CheckCircle2 className="size-5 text-emerald-600" />
              <span className="text-lg font-bold text-foreground">shadcn/ui + Tailwind v4</span>
            </div>
            <p className="mt-2 text-xs text-muted-foreground">
              বাংলা ফন্ট (Noto Sans Bengali) সহ অপ্টিমাইজড টাইপোগ্রাফি ও থিম কনফিগারেশন।
            </p>
          </div>
        </div>

        {/* Reference PDFs Inspection Card */}
        <div className="rounded-xl border border-border bg-card p-6">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h3 className="text-lg font-semibold text-foreground">
                রিপোর্ট রেফারেন্স ও দৃশ্যমান পরিদর্শন (Visual Inspection)
              </h3>
              <p className="text-xs text-muted-foreground">
                উভয় পিডিএফ ডকুমেন্ট বিশ্লেষণ করে পৃষ্ঠা বিন্যাস, মার্জিন ও বাংলা ফন্ট আচরণ নথিভুক্ত করা হয়েছে।
              </p>
            </div>
            <span className="rounded-md bg-primary/10 px-2.5 py-1 text-xs font-medium text-primary">
              docs/references/
            </span>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            {referencePdfs.map((pdf) => (
              <div
                key={pdf.title}
                className="flex flex-col justify-between rounded-lg border border-border bg-background p-4"
              >
                <div>
                  <div className="flex items-center gap-2 font-semibold text-foreground">
                    <FileText className="size-4 text-primary" />
                    <span>{pdf.title}</span>
                    <span className="text-xs font-normal text-muted-foreground">
                      ({pdf.pages} পাতা)
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-muted-foreground">{pdf.desc}</p>
                </div>
                <div className="mt-4 border-t border-border/60 pt-3 text-xs text-foreground/80">
                  <span className="font-medium text-muted-foreground">কাঠামো: </span>
                  {pdf.rowsPerPage}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Six Context Documents Section */}
        <div className="rounded-xl border border-border bg-card p-6">
          <div className="mb-4">
            <h3 className="text-lg font-semibold text-foreground">
              প্রকল্পের ৬টি মূল কনটেক্সট ডকুমেন্ট
            </h3>
            <p className="text-xs text-muted-foreground">
              সিস্টেম ডেভেলপমেন্ট ও স্থাপত্য সিদ্ধান্তের জন্য নির্ধারিত একক সত্য উৎস (Single Source of Truth)।
            </p>
          </div>

          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {contextDocs.map((doc) => (
              <div
                key={doc.name}
                className="flex items-start gap-3 rounded-lg border border-border bg-background p-3.5 transition-colors hover:border-primary/40"
              >
                <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-emerald-600" />
                <div className="space-y-0.5">
                  <div className="font-mono text-xs font-semibold text-foreground">
                    {doc.name}
                  </div>
                  <div className="text-xs text-muted-foreground">{doc.desc}</div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Next Step Phase 1 Section */}
        <div id="next-phase" className="rounded-xl border border-dashed border-primary/40 bg-primary/5 p-6">
          <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
            <div className="space-y-1">
              <span className="text-xs font-semibold tracking-wider text-primary uppercase">
                পরবর্তী পর্যায়
              </span>
              <h3 className="text-lg font-bold text-foreground">
                ফেজ ১ — ডাটাবেজ ভিত্তি, অথেনটিকেশন ও আরবিএসি (RBAC)
              </h3>
              <p className="text-xs text-muted-foreground">
                Better Auth ইন্টিগ্রেশন, ৩টি রোল (Admin, Editor, Viewer), ড্রিজল স্কিমা মাইগ্রেশন এবং সার্ভার অথরাইজেশন।
              </p>
            </div>
            <div className="shrink-0">
              <div className="inline-flex items-center gap-2 rounded-md bg-primary px-4 py-2 text-xs font-semibold text-primary-foreground shadow-xs">
                প্রস্তুত <ArrowRight className="size-4" />
              </div>
            </div>
          </div>
        </div>
      </div>
    </AppShell>
  );
}
