"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ShieldCheck, FileSpreadsheet, SlidersHorizontal } from "lucide-react";
import { cn } from "@/lib/utils";
import { useI18n } from "@/lib/i18n";

interface AdminTab {
  titleBn: string;
  titleEn: string;
  href: string;
  icon: typeof ShieldCheck;
}

const adminTabs: AdminTab[] = [
  {
    titleBn: "সিস্টেম সেটিংস",
    titleEn: "System Settings",
    href: "/settings",
    icon: SlidersHorizontal,
  },
  {
    titleBn: "পদবি ক্যাটালগ",
    titleEn: "Designations",
    href: "/designations",
    icon: ShieldCheck,
  },
  {
    titleBn: "ইম্পোর্ট হিস্টরি",
    titleEn: "Import History",
    href: "/imports",
    icon: FileSpreadsheet,
  },
];

export function AdminSubNav() {
  const pathname = usePathname();
  const { locale } = useI18n();

  return (
    <div className="max-w-5xl border-b border-border mb-6">
      <div className="flex items-center gap-1.5 overflow-x-auto -mb-px">
        {adminTabs.map((tab) => {
          const isActive =
            pathname === tab.href || pathname.startsWith(`${tab.href}/`);
          const Icon = tab.icon;
          const title = locale === "en" ? tab.titleEn : tab.titleBn;

          return (
            <Link
              key={tab.href}
              href={tab.href}
              className={cn(
                "inline-flex items-center gap-2 px-3 py-2.5 text-[13.5px] font-medium border-b-2 whitespace-nowrap transition-colors duration-150 rounded-t-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                isActive
                  ? "border-primary text-foreground"
                  : "border-transparent text-muted-foreground hover:text-foreground hover:border-border"
              )}
              aria-current={isActive ? "page" : undefined}
            >
              <Icon
                className={cn(
                  "size-4 shrink-0 transition-colors",
                  isActive ? "text-primary" : "text-muted-foreground"
                )}
              />
              <span>{title}</span>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
