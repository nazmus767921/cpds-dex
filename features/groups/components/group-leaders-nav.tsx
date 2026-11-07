"use client";

import { useState, useMemo, useRef, useEffect } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { Search, X, Users, ChevronRight } from "lucide-react";
import { cn } from "cn";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { extractBadgeSuffix } from "@/domain/groups/group-badge-helpers";
import { compareBadgeNumbers } from "@/domain/people/badge-sorter";
import { enToBnDigits } from "@/domain/reports/badge-type-mapper";
import type { GroupListItem } from "../services/group-service";

interface GroupLeadersNavProps {
  groups: GroupListItem[];
  activeGroupId?: string;
  className?: string;
  onItemClick?: () => void;
}

export function GroupLeadersNavContent({
  groups,
  activeGroupId: propActiveGroupId,
  className,
  onItemClick,
}: GroupLeadersNavProps) {
  const params = useParams();
  const activeGroupId =
    propActiveGroupId || (typeof params?.id === "string" ? params.id : "");
  const [query, setQuery] = useState("");
  const activeItemRef = useRef<HTMLAnchorElement | null>(null);

  // Sort groups naturally by leader badge number, tiebreak by sortOrder
  const sortedGroups = useMemo(() => {
    return [...groups].sort((a, b) => {
      const cmp = compareBadgeNumbers(
        a.leader.badgeNoOriginal,
        b.leader.badgeNoOriginal
      );
      if (cmp !== 0) return cmp;
      return a.sortOrder - b.sortOrder;
    });
  }, [groups]);

  // Real-time client search by leader name, badge number, suffix, or computed slug
  const filteredGroups = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return sortedGroups;
    return sortedGroups.filter((g) => {
      const leaderName = (g.leader.fullName || "").toLowerCase();
      const badgeOriginal = (g.leader.badgeNoOriginal || "").toLowerCase();
      const suffix = extractBadgeSuffix(g.leader.badgeNoOriginal).toLowerCase();
      const slug = (g.computedExportSlug || "").toLowerCase();
      return (
        leaderName.includes(q) ||
        badgeOriginal.includes(q) ||
        suffix.includes(q) ||
        slug.includes(q)
      );
    });
  }, [sortedGroups, query]);

  // Auto-scroll active group into view on initial mount and route change
  useEffect(() => {
    if (activeItemRef.current) {
      activeItemRef.current.scrollIntoView({
        block: "nearest",
        behavior: "smooth",
      });
    }
  }, [activeGroupId]);

  return (
    <div className={cn("flex flex-col h-full bg-card select-none", className)}>
      {/* Search Bar & Header */}
      <div className="p-3 border-b border-border space-y-2 shrink-0">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-foreground">
            <Users className="size-3.5 text-muted-foreground" />
            <span>গ্রুপ তালিকা</span>
          </div>
          <Badge variant="secondary" className="font-mono tabular-nums text-[10px] px-1.5 py-0">
            {`${enToBnDigits(groups.length)}টি`}
          </Badge>
        </div>

        <div className="relative">
          <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 size-3.5 text-muted-foreground pointer-events-none" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="নাম বা ব্যাজ দিয়ে খুঁজুন..."
            className="h-8 pl-8 pr-7 text-xs sm:text-xs bg-background/50 focus-visible:ring-1"
          />
          {query.length > 0 && (
            <button
              type="button"
              onClick={() => setQuery("")}
              className="absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors p-0.5"
              aria-label="সার্চ মুছুন"
            >
              <X className="size-3" />
            </button>
          )}
        </div>

        {query.trim().length > 0 && (
          <div className="text-[11px] text-muted-foreground font-mono tabular-nums px-0.5">
            {`${enToBnDigits(filteredGroups.length)}টি গ্রুপ পাওয়া গেছে`}
          </div>
        )}
      </div>

      {/* Scrollable Group Leaders List */}
      <div className="flex-1 overflow-y-auto p-2 space-y-1 min-h-0">
        {filteredGroups.length === 0 ? (
          <div className="py-8 text-center text-xs text-muted-foreground">
            কোনো গ্রুপ পাওয়া যায়নি
          </div>
        ) : (
          filteredGroups.map((g) => {
            const isActive = g.id === activeGroupId;
            const badgeSuffix = extractBadgeSuffix(g.leader.badgeNoOriginal);

            return (
              <Link
                key={g.id}
                ref={isActive ? activeItemRef : undefined}
                href={`/groups/${g.id}`}
                prefetch={true}
                onClick={onItemClick}
                className={cn(
                  "group flex items-center gap-2 px-2.5 py-1.5 rounded-md text-xs transition-colors duration-100 outline-none select-none",
                  "focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1",
                  isActive
                    ? "bg-primary/10 text-primary font-medium border border-primary/50 shadow-xs"
                    : "border border-transparent text-foreground hover:bg-muted/70 hover:text-foreground"
                )}
                title={`গ্রুপ লিডার: ${g.leader.fullName} | ব্যাজ: ${g.leader.badgeNoOriginal || "নেই"} | সদস্য: ${enToBnDigits(g.memberCount)} জন`}
              >
                {/* 2nd Part of Badge Number */}
                <span
                  className={cn(
                    "inline-flex items-center justify-center min-w-[1.75rem] h-5 px-1 rounded font-mono tabular-nums text-[11px] font-semibold border shrink-0 leading-none",
                    isActive
                      ? "border-primary/40 bg-background text-primary"
                      : "border-border/70 bg-muted/40 text-muted-foreground group-hover:border-border"
                  )}
                >
                  {badgeSuffix}
                </span>

                {/* Leader Name */}
                <span className="truncate flex-1 font-medium leading-relaxed">
                  {g.leader.fullName}
                </span>

                {/* Member Count Pill */}
                <span className="text-[11px] font-mono tabular-nums text-muted-foreground shrink-0 pl-1">
                  {enToBnDigits(g.memberCount)}
                </span>
              </Link>
            );
          })
        )}
      </div>
    </div>
  );
}

/**
 * Desktop Left Sidebar for navigating through group leaders.
 */
export function GroupLeadersSidebar({
  groups,
  activeGroupId,
  className,
}: {
  groups: GroupListItem[];
  activeGroupId?: string;
  className?: string;
}) {
  return (
    <aside
      className={cn(
        "hidden lg:flex flex-col w-64 xl:w-72 shrink-0 border border-border rounded-lg overflow-hidden bg-card lg:h-full lg:max-h-full",
        className
      )}
      aria-label="গ্রুপ লিডার নেভিগেশন"
    >
      <GroupLeadersNavContent groups={groups} activeGroupId={activeGroupId} />
    </aside>
  );
}

/**
 * Mobile/Tablet Drawer Trigger for navigating through group leaders.
 */
export function GroupLeadersMobileDrawer({
  groups,
  activeGroupId,
  currentLeaderName,
  currentBadgeSuffix,
}: {
  groups: GroupListItem[];
  activeGroupId: string;
  currentLeaderName: string;
  currentBadgeSuffix: string;
}) {
  const [open, setOpen] = useState(false);

  return (
    <div className="lg:hidden shrink-0 w-full">
      <Button
        type="button"
        variant="outline"
        size="sm"
        onClick={() => setOpen(true)}
        className="h-9 gap-2 px-3 text-xs font-normal border-border w-full justify-between bg-card hover:bg-accent"
        aria-label="সকল গ্রুপ তালিকা দেখুন"
      >
        <div className="flex items-center gap-2 truncate">
          <Users className="size-3.5 text-muted-foreground shrink-0" />
          <span className="text-muted-foreground text-xs">গ্রুপ:</span>
          <span className="font-mono tabular-nums font-semibold px-1.5 py-0.5 rounded border bg-muted/60 text-[11px] shrink-0">
            {currentBadgeSuffix}
          </span>
          <span className="truncate font-medium text-foreground">
            {currentLeaderName}
          </span>
        </div>
        <div className="flex items-center gap-1 shrink-0 text-muted-foreground text-[11px]">
          <span>{`${enToBnDigits(groups.length)}টি`}</span>
          <ChevronRight className="size-3.5" />
        </div>
      </Button>

      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent side="left" className="p-0 w-80 sm:w-96 flex flex-col h-full">
          <SheetHeader className="sr-only">
            <SheetTitle>গ্রুপ লিডার নেভিগেশন</SheetTitle>
          </SheetHeader>
          <div className="flex-1 overflow-hidden pt-6">
            <GroupLeadersNavContent
              groups={groups}
              activeGroupId={activeGroupId}
              onItemClick={() => setOpen(false)}
            />
          </div>
        </SheetContent>
      </Sheet>
    </div>
  );
}
