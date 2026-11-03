"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { UserCog, ShieldCheck, History, FileSpreadsheet, SlidersHorizontal } from "lucide-react";
import { cn } from "@/lib/utils";

interface AdminTab {
  titleBn: string;
  href: string;
  icon: typeof UserCog;
}

const adminTabs: AdminTab[] = [
  {
    titleBn: "ব্যবহারকারী",
    href: "/users",
    icon: UserCog,
  },
  {
    titleBn: "পদবি ক্যাটালগ",
    href: "/designations",
    icon: ShieldCheck,
  },
  {
    titleBn: "অডিট লগ",
    href: "/audit-logs",
    icon: History,
  },
  {
    titleBn: "আমদানির ইতিহাস",
    href: "/imports",
    icon: FileSpreadsheet,
  },
  {
    titleBn: "সিস্টেম সেটিংস",
    href: "/settings",
    icon: SlidersHorizontal,
  },
];

export function AdminSubNav() {
  const pathname = usePathname();

  return (
    <div className="border-b border-border mb-6">
      <div className="flex items-center gap-1 sm:gap-2 overflow-x-auto pb-px">
        {adminTabs.map((tab) => {
          const isActive =
            pathname === tab.href ||
            (tab.href !== "/users" && pathname.startsWith(tab.href));
          const Icon = tab.icon;

          return (
            <Link
              key={tab.href}
              href={tab.href}
              className={cn(
                "inline-flex items-center gap-2 px-3 py-2 text-xs sm:text-sm font-medium border-b-2 transition-colors whitespace-nowrap",
                isActive
                  ? "border-primary text-foreground font-semibold"
                  : "border-transparent text-muted-foreground hover:text-foreground hover:border-muted"
              )}
              aria-current={isActive ? "page" : undefined}
            >
              <Icon className="size-3.5 sm:size-4 shrink-0" />
              <span>{tab.titleBn}</span>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
