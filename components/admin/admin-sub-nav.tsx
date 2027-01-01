"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { cn } from "@/lib/utils";
import { useI18n } from "@/lib/i18n";
import { ShieldCheckIcon, SpreadsheetIcon, FilterSlidersIcon } from "@/lib/icons";

interface AdminTab {
  titleBn: string;
  titleEn: string;
  href: string;
  icon: typeof ShieldCheckIcon;
}

const adminTabs: AdminTab[] = [
  {
    titleBn: "সিস্টেম সেটিংস",
    titleEn: "System Settings",
    href: "/settings",
    icon: FilterSlidersIcon,
  },
  {
    titleBn: "পদবি ক্যাটালগ",
    titleEn: "Designations",
    href: "/designations",
    icon: ShieldCheckIcon,
  },
  {
    titleBn: "ইম্পোর্ট হিস্টরি",
    titleEn: "Import History",
    href: "/imports",
    icon: SpreadsheetIcon,
  },
];

export function AdminSubNav() {
  const pathname = usePathname();
  const { locale } = useI18n();

  // Only render the persistent admin tab bar on top-level admin tabs
  if (
    pathname !== "/settings" &&
    pathname !== "/designations" &&
    pathname !== "/imports"
  ) {
    return null;
  }

  return (
    <div className="shrink-0 w-full border-b border-border bg-muted/20 rounded-t-lg px-2">
      <nav
        aria-label={locale === "en" ? "Administration navigation" : "প্রশাসন নেভিগেশন"}
        className="flex items-center gap-1 overflow-x-auto -mb-px"
      >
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
                "inline-flex items-center gap-1.5 h-10 px-3 text-xs sm:text-[13px] font-medium border-b-2 whitespace-nowrap transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring",
                isActive
                  ? "border-primary text-foreground font-semibold"
                  : "border-transparent text-muted-foreground hover:text-foreground hover:border-border/80"
              )}
              aria-current={isActive ? "page" : undefined}
            >
              <Icon
                filled={isActive}
                className={cn(
                  "size-3.5 shrink-0 transition-colors",
                  isActive ? "text-primary" : "text-muted-foreground"
                )}
              />
              <span>{title}</span>
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
