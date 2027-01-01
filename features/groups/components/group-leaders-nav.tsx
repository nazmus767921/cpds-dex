"use client";

import { useState, useMemo, useRef, useEffect } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { AnimatePresence } from "motion/react";
import {
  SlidingPill,
  useSlidingIndicator,
} from "@/components/ui/sliding-highlight";
import { SPRING_GLIDE, SPRING_HOVER } from "@/lib/motion";

import { cn } from "@/lib/utils";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import {
  SearchIcon,
  CloseIcon,
  MembersIcon,
  ChevronRightIcon,
  WarningIcon,
} from "@/lib/icons";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { extractBadgeSuffix } from "@/domain/groups/group-badge-helpers";
import { compareBadgeNumbers } from "@/domain/people/badge-sorter";
import { enToBnDigits } from "@/domain/reports/badge-type-mapper";
import { getGroupIssues } from "../lib/group-issues";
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
  const [onlyIssues, setOnlyIssues] = useState(false);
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

  const issuesGroupCount = useMemo(
    () => sortedGroups.filter((g) => getGroupIssues(g).hasIssues).length,
    [sortedGroups]
  );

  const filteredGroups = useMemo(() => {
    const q = query.trim().toLowerCase();
    return sortedGroups.filter((g) => {
      if (onlyIssues && !getGroupIssues(g).hasIssues) return false;
      if (!q) return true;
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
  }, [sortedGroups, query, onlyIssues]);

  const {
    setContainer: setListContainer,
    activeKey: sliderActiveKey,
    activeRect,
    hoverRect,
    hasPositionedActive,
    hasPositionedHover,
    clearHover,
    getItemProps,
  } = useSlidingIndicator<string>(activeGroupId || null, [
    filteredGroups.length,
    query,
    onlyIssues,
  ]);

  useEffect(() => {
    if (activeItemRef.current) {
      activeItemRef.current.scrollIntoView({
        block: "nearest",
        behavior: "smooth",
      });
    }
  }, [activeGroupId]);

  const totalMembers = useMemo(
    () => filteredGroups.reduce((sum, g) => sum + (g.memberCount || 0), 0),
    [filteredGroups]
  );

  return (
    <TooltipProvider delay={200}>
      <div className={cn("flex flex-col h-full bg-sidebar/40 select-none", className)}>
      {/* Quiet Header & SearchIcon */}
      <div className="px-3 pt-3 pb-2.5 border-b border-border/70 space-y-2.5 shrink-0">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-foreground">
            <MembersIcon className="size-3.5 text-muted-foreground" />
            <span>গ্রুপ তালিকা</span>
          </div>
          <span className="font-mono tabular-nums text-[11px] text-muted-foreground">
            {`${enToBnDigits(groups.length)}টি`}
          </span>
        </div>

        <div className="relative">
          <SearchIcon className="absolute left-2.5 top-1/2 -translate-y-1/2 size-3.5 text-muted-foreground pointer-events-none" />
          <Input
            data-page-search="secondary"
            aria-keyshortcuts="Control+F"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="নাম বা ব্যাজ দিয়ে খুঁজুন..."
            className="h-8 pl-8 pr-7 text-base sm:text-xs bg-card border-border/80 rounded-md focus-visible:ring-1"
          />
          {query.length > 0 && (
            <button
              type="button"
              onClick={() => setQuery("")}
              className="absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors p-0.5"
              aria-label="সার্চ মুছুন"
            >
              <CloseIcon className="size-3" />
            </button>
          )}
        </div>
      </div>

      {/* Clean Calm Navigation List */}
      <div
        ref={setListContainer}
        className="relative flex-1 overflow-y-auto px-1.5 py-1.5 space-y-0.5 min-h-0"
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

        {filteredGroups.length === 0 ? (
          <div className="py-10 text-center text-xs text-muted-foreground space-y-2">
            <p>কোনো গ্রুপ পাওয়া যায়নি</p>
            {onlyIssues && (
              <Button
                type="button"
                variant="outline"
                size="xs"
                onClick={() => setOnlyIssues(false)}
                className="text-xs"
              >
                সব গ্রুপ দেখুন
              </Button>
            )}
          </div>
        ) : (
          filteredGroups.map((g) => {
            const isActive = sliderActiveKey === g.id;
            const badgeSuffix = extractBadgeSuffix(g.leader.badgeNoOriginal);
            const issueSummary = getGroupIssues(g);
            const hasIssues = issueSummary.hasIssues;
            const itemProps = getItemProps(g.id);

            const titleParts = [
              `গ্রুপ লিডার: ${g.leader.fullName}`,
              `ব্যাজ: ${g.leader.badgeNoOriginal || "নেই"}`,
              `সদস্য: ${enToBnDigits(g.memberCount)} জন`,
            ];
            if (hasIssues) {
              titleParts.push(`সমস্যা: ${issueSummary.tooltipBn}`);
            }

            return (
              <Link
                key={g.id}
                ref={isActive ? activeItemRef : undefined}
                data-sliding-key={g.id}
                href={`/groups/${g.id}`}
                onClick={() => {
                  itemProps.onClick?.();
                  onItemClick?.();
                }}
                onPointerEnter={itemProps.onPointerEnter}
                onFocus={itemProps.onFocus}
                aria-current={isActive ? "page" : undefined}
                className={cn(
                  "group relative z-10 flex items-center gap-2 h-8.5 px-2.5 rounded-md text-[13px] transition-colors outline-none select-none overflow-hidden border-l-2",
                  "focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring",
                  isActive
                    ? "border-transparent text-primary font-semibold duration-150 delay-80"
                    : hasIssues
                    ? "border-[var(--status-warning)] text-foreground/85 hover:text-foreground rounded-l-none duration-150 delay-0"
                    : "border-transparent text-foreground/80 hover:text-foreground duration-150 delay-0"
                )}
                title={titleParts.join(" | ")}
              >
                {/* Quiet Tabular Index */}
                <span
                  className={cn(
                    "relative z-10 w-6 text-right font-mono tabular-nums text-[11px] shrink-0 transition-colors",
                    isActive
                      ? "text-primary font-semibold duration-150 delay-80"
                      : "text-muted-foreground/75 group-hover:text-muted-foreground duration-150 delay-0"
                  )}
                >
                  {badgeSuffix || "—"}
                </span>

                {/* Leader Name */}
                <span className="relative z-10 truncate flex-1 leading-snug">
                  {g.leader.fullName}
                </span>

                {/* Issue Indicator with Bengali Tooltip */}
                {hasIssues && (
                  <Tooltip>
                    <TooltipTrigger
                      render={
                        <span
                          aria-label={`সমস্যা: ${issueSummary.tooltipBn}`}
                          className={cn(
                            "relative z-10 inline-flex items-center justify-center shrink-0 transition-colors",
                            isActive
                              ? "text-primary duration-150 delay-80"
                              : "text-[var(--status-warning)] duration-150 delay-0"
                          )}
                        >
                          <WarningIcon className="size-3.5" aria-hidden="true" />
                        </span>
                      }
                    />
                    <TooltipContent side="right" className="text-xs max-w-56">
                      {issueSummary.tooltipBn}
                    </TooltipContent>
                  </Tooltip>
                )}

                {/* Subtle Member Count */}
                <span
                  className={cn(
                    "relative z-10 font-mono tabular-nums text-[11px] shrink-0 transition-colors",
                    isActive
                      ? "text-primary/90 font-medium duration-150 delay-80"
                      : "text-muted-foreground/70 group-hover:text-muted-foreground duration-150 delay-0"
                  )}
                >
                  {enToBnDigits(g.memberCount)}
                </span>
              </Link>
            );
          })
        )}
      </div>

      {/* Quiet Footer with Issue Filter Toggle */}
      <div className="shrink-0 flex items-center justify-between gap-2 border-t border-border/70 px-3 py-2 text-[11px] text-muted-foreground font-mono tabular-nums">
        <div className="flex items-center gap-2 min-w-0">
          <span className="truncate">
            {query.trim().length > 0 || onlyIssues
              ? `${enToBnDigits(filteredGroups.length)}টি পাওয়া গেছে`
              : `${enToBnDigits(filteredGroups.length)}টি গ্রুপ`}
          </span>
          {issuesGroupCount > 0 && (
            <button
              type="button"
              onClick={() => setOnlyIssues((prev) => !prev)}
              aria-pressed={onlyIssues}
              aria-label={
                onlyIssues
                  ? `সব গ্রুপ দেখুন (বর্তমানে ${enToBnDigits(issuesGroupCount)}টি সমস্যাসহ গ্রুপ ফিল্টার করা আছে)`
                  : `শুধু সমস্যাসহ ${enToBnDigits(issuesGroupCount)}টি গ্রুপ দেখুন`
              }
              className={cn(
                "inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[11px] font-sans transition-colors shrink-0 border",
                "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                onlyIssues
                  ? "bg-[var(--status-warning-bg)] text-[var(--status-warning)] border-[var(--status-warning-border)] font-semibold"
                  : "border-transparent text-[var(--status-warning)] hover:bg-[var(--status-warning-bg)] hover:border-[var(--status-warning-border)]"
              )}
              title={
                onlyIssues
                  ? "সব গ্রুপ দেখাতে ক্লিক করুন"
                  : "শুধু সমস্যাসহ গ্রুপ দেখাতে ক্লিক করুন"
              }
            >
              <WarningIcon className="size-3 shrink-0" aria-hidden="true" />
              <span className="font-mono tabular-nums">
                {`${enToBnDigits(issuesGroupCount)}টি সমস্যা`}
              </span>
            </button>
          )}
        </div>
        <span className="shrink-0">{`${enToBnDigits(totalMembers)} জন`}</span>
      </div>
      </div>
    </TooltipProvider>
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
          <MembersIcon className="size-3.5 text-muted-foreground shrink-0" />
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
          <ChevronRightIcon className="size-3.5" />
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
