"use client";

import { useState, useMemo, useRef, useEffect } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { Search, X, Users, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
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

  useEffect(() => {
    if (activeItemRef.current) {
      activeItemRef.current.scrollIntoView({
        block: "nearest",
        behavior: "smooth",
      });
    }
  }, [activeGroupId]);

  return (
    <div className={cn("flex flex-col h-full bg-muted/20 select-none", className)}>
      {/* Search Bar & Header */}
      <div className="p-3 border-b border-border space-y-2 shrink-0">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-foreground">
            <Users className="size-3.5 text-muted-foreground" />
            <span>গ্রুপ তালিকা</span>
          </div>
          <Badge variant="secondary" className="font-mono tabular-nums text-xs px-1.5 py-0">
            {`${enToBnDigits(groups.length)}টি`}
          </Badge>
        </div>

        <div className="relative">
          <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 size-3.5 text-muted-foreground pointer-events-none" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="নাম বা ব্যাজ দিয়ে খুঁজুন..."
            className="h-8 pl-8 pr-7 text-base sm:text-xs bg-card focus-visible:ring-1"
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
          <div className="text-xs text-muted-foreground font-mono tabular-nums px-0.5">
            {`${enToBnDigits(filteredGroups.length)}টি গ্রুপ পাওয়া গেছে`}
          </div>
        )}
      </div>

      {/* Scrollable Group Leaders List */}
      <div className="flex-1 overflow-y-auto p-1.5 space-y-0.5 min-h-0">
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
                  "group relative flex items-center gap-2 px-2.5 py-1.5 rounded-md text-[13px] transition-colors duration-100 outline-none select-none overflow-hidden",
                  "focus-visible:ring-2 focus-visible:ring-ring",
                  isActive
                    ? "bg-card text-foreground font-medium border border-primary/30"
                    : "border border-transparent text-foreground/80 hover:bg-muted/80 hover:text-foreground"
                )}
                title={`গ্রুপ লিডার: ${g.leader.fullName} | ব্যাজ: ${g.leader.badgeNoOriginal || "নেই"} | সদস্য: ${enToBnDigits(g.memberCount)} জন`}
              >
                {isActive && (
                  <span
                    aria-hidden="true"
                    className="absolute left-0 top-1.5 bottom-1.5 w-0.5 rounded-r-full bg-primary"
                  />
                )}

                {/* 2nd Part of Badge Number */}
                <span
                  className={cn(
                    "inline-flex items-center justify-center min-w-[1.75rem] h-5 px-1 rounded-sm font-mono tabular-nums text-xs font-semibold border shrink-0 leading-none",
                    isActive
                      ? "border-primary/35 bg-[var(--status-success-bg)] text-primary"
                      : "border-border bg-card text-muted-foreground"
                  )}
                >
                  {badgeSuffix}
                </span>

                {/* Leader Name */}
                <span className="truncate flex-1 font-medium leading-snug">
                  {g.leader.fullName}
                </span>

                {/* Member Count */}
                <span className="text-xs font-mono tabular-nums text-muted-foreground shrink-0 pl-1">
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
 * Flush Desktop Master-Detail Pane for navigating through group leaders.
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
        "hidden lg:flex flex-col w-56 xl:w-64 shrink-0 border-r border-border overflow-hidden bg-muted/20 lg:h-full lg:max-h-full",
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
        className="h-9 gap-2 px-3 text-[13px] font-normal border-border w-full justify-between bg-muted/30 hover:bg-muted/60"
        aria-label="সকল গ্রুপ তালিকা দেখুন"
      >
        <div className="flex items-center gap-2 truncate">
          <Users className="size-3.5 text-muted-foreground shrink-0" />
          <span className="text-muted-foreground text-xs">গ্রুপ:</span>
          <span className="font-mono tabular-nums font-semibold px-1.5 py-0.5 rounded-sm border border-border bg-card text-xs shrink-0">
            {currentBadgeSuffix}
          </span>
          <span className="truncate font-medium text-foreground">
            {currentLeaderName}
          </span>
        </div>
        <div className="flex items-center gap-1 shrink-0 text-muted-foreground text-xs font-mono tabular-nums">
          <span>{`${enToBnDigits(groups.length)}টি`}</span>
          <ChevronRight className="size-3.5" />
        </div>
      </Button>

      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent side="left" className="p-0 w-80 sm:w-96 flex flex-col h-full">
          <SheetHeader className="sr-only">
            <SheetTitle>গ্রুপ লিডার নেভিগেশন</SheetTitle>
          </SheetHeader>
          <div className="flex-1 overflow-hidden">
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
