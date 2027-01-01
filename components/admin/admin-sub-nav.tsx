"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { AnimatePresence } from "motion/react";

import { cn } from "@/lib/utils";
import { useI18n } from "@/lib/i18n";
import { ShieldCheckIcon, SpreadsheetIcon, FilterSlidersIcon } from "@/lib/icons";
import {
  SlidingPill,
  useSlidingIndicator,
} from "@/components/ui/sliding-highlight";
import { SPRING_GLIDE, SPRING_HOVER } from "@/lib/motion";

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

  const activeTabHref =
    adminTabs.find(
      (tab) => pathname === tab.href || pathname.startsWith(`${tab.href}/`)
    )?.href ?? null;

  const {
    setContainer: setNavContainer,
    activeKey: activeTabKey,
    settledActiveKey: settledTabKey,
    activeRect,
    hoverRect,
    hasPositionedActive,
    hasPositionedHover,
    clearHover,
    getItemProps,
  } = useSlidingIndicator<string>(activeTabHref, [locale]);

  // Only render the persistent admin tab bar on top-level admin tabs
  if (
    pathname !== "/settings" &&
    pathname !== "/designations" &&
    pathname !== "/imports"
  ) {
    return null;
  }

  return (
    <div className="shrink-0 w-full border-b border-border bg-muted/20 rounded-t-lg px-2 py-1.5">
      <div
        ref={setNavContainer}
        className="relative flex items-center gap-1 overflow-x-auto"
        role="navigation"
        aria-label={locale === "en" ? "Administration navigation" : "প্রশাসন নেভিগেশন"}
        onPointerLeave={clearHover}
      >
        {/* Subtle gliding hover pill */}
        <AnimatePresence>
          {hoverRect && (
            <SlidingPill
              rect={hoverRect}
              ready={hasPositionedHover}
              transition={SPRING_HOVER}
              className="rounded-md bg-muted/80"
            />
          )}
        </AnimatePresence>

        {/* Single persistent solid Heritage Pine active pill */}
        <SlidingPill
          rect={activeRect}
          ready={hasPositionedActive}
          transition={SPRING_GLIDE}
          className="rounded-md bg-primary/15"
        />

        {adminTabs.map((tab) => {
          const isActive = activeTabKey === tab.href;
          const isIconFilled = settledTabKey === tab.href;
          const Icon = tab.icon;
          const title = locale === "en" ? tab.titleEn : tab.titleBn;
          const itemProps = getItemProps(tab.href);

          return (
            <Link
              key={tab.href}
              href={tab.href}
              {...itemProps}
              className={cn(
                "relative z-10 inline-flex items-center gap-1.5 h-8.5 px-3 rounded-md text-xs sm:text-[13px] font-medium whitespace-nowrap transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring",
                isActive
                  ? "text-primary font-semibold duration-150 delay-80"
                  : "text-muted-foreground hover:text-foreground duration-150 delay-0"
              )}
              aria-current={isActive ? "page" : undefined}
            >
              <Icon
                filled={isIconFilled}
                className={cn(
                  "relative z-10 size-3.5 shrink-0 transition-colors",
                  isActive
                    ? "text-primary duration-150 delay-80"
                    : "text-muted-foreground duration-150 delay-0"
                )}
              />
              <span className="relative z-10">{title}</span>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
