"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { AnimatePresence } from "motion/react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  SlidingPill,
  useSlidingIndicator,
} from "@/components/ui/sliding-highlight";
import { SPRING_GLIDE, SPRING_HOVER } from "@/lib/motion";
import {
  CheckCircleIcon,
  ChevronDownIcon,
  ChevronRightIcon,
  ErrorCircleIcon,
  FileTextIcon,
  InfoIcon,
  RefreshIcon,
  WarningIcon,
} from "@/lib/icons";
import { cn } from "@/lib/utils";
import { useI18n } from "@/lib/i18n";
import { enToBnDigits } from "@/domain/reports/badge-type-mapper";
import { getIssuesWorkbenchAction } from "../actions/issues-actions";
import { useIssues } from "./issues-provider";
import { IssueCategoryFixer } from "./issue-category-fixer";
import {
  isValidIssueCategoryCode,
  type IssueCategoryCode,
  type IssueCategoryMeta,
  type IssuesWorkbenchPayload,
} from "../types";

export interface IssuesWorkbenchClientProps {
  initialData: IssuesWorkbenchPayload;
  initialCategory?: string | null;
}

export function IssuesWorkbenchClient({
  initialData,
  initialCategory,
}: IssuesWorkbenchClientProps) {
  const { locale } = useI18n();
  const isEn = locale === "en";
  const fmt = (val: number | string) => (isEn ? String(val) : enToBnDigits(val));
  const { refreshIssues, refreshNonce } = useIssues();

  const [data, setData] = useState<IssuesWorkbenchPayload>(initialData);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const pickDefaultCategory = useCallback(
    (payload: IssuesWorkbenchPayload, preferred?: string | null): IssueCategoryCode => {
      if (isValidIssueCategoryCode(preferred)) {
        return preferred;
      }
      const firstUrgent = payload.categories.find(
        (c) => (c.severity === "error" || c.severity === "warning") && c.count > 0
      );
      if (firstUrgent) return firstUrgent.code;
      const firstInfo = payload.categories.find(
        (c) => c.severity === "info" && c.count > 0
      );
      if (firstInfo) return firstInfo.code;
      return "UNASSIGNED_ACTIVE_PERSONNEL";
    },
    []
  );

  const [selectedCategory, setSelectedCategory] = useState<IssueCategoryCode>(() =>
    pickDefaultCategory(initialData, initialCategory)
  );

  const [hygieneExpanded, setHygieneExpanded] = useState<boolean>(() => {
    if (!isValidIssueCategoryCode(initialCategory)) return false;
    const cat = initialData.categories.find((c) => c.code === initialCategory);
    return cat?.severity === "info";
  });

  const reloadWorkbench = useCallback(async () => {
    setIsRefreshing(true);
    try {
      const res = await getIssuesWorkbenchAction();
      if (res.success) {
        setData(res.data);
      }
    } finally {
      setIsRefreshing(false);
    }
  }, []);

  // Sync whenever global Quick-Fix Sheet resolves something
  useEffect(() => {
    if (refreshNonce > 0) {
      void reloadWorkbench();
    }
  }, [refreshNonce, reloadWorkbench]);

  const handleSelectCategory = (code: IssueCategoryCode) => {
    setSelectedCategory(code);
    try {
      const url = new URL(window.location.href);
      url.searchParams.set("category", code);
      window.history.replaceState(null, "", url.toString());
    } catch {
      // Ignore URL update errors
    }
  };

  const handleResolved = async () => {
    await refreshIssues({ syncRouter: true });
  };

  const nextUnresolvedCategory = useMemo(
    () =>
      data.categories.find(
        (c) =>
          c.code !== selectedCategory &&
          (c.severity === "error" || c.severity === "warning") &&
          c.count > 0
      ),
    [data.categories, selectedCategory]
  );

  const errorCategories = useMemo(
    () => data.categories.filter((c) => c.severity === "error"),
    [data.categories]
  );
  const warningCategories = useMemo(
    () => data.categories.filter((c) => c.severity === "warning"),
    [data.categories]
  );
  const infoCategories = useMemo(
    () => data.categories.filter((c) => c.severity === "info"),
    [data.categories]
  );

  const activeCategoryMeta = useMemo(
    () =>
      data.categories.find((c) => c.code === selectedCategory) ??
      data.categories[0],
    [data.categories, selectedCategory]
  );

  const {
    setContainer: setRailContainer,
    activeKey: railActiveKey,
    settledActiveKey: railSettledKey,
    activeRect: railActiveRect,
    hoverRect: railHoverRect,
    hasPositionedActive: railActiveReady,
    hasPositionedHover: railHoverReady,
    clearHover: clearRailHover,
    getItemProps: getRailItemProps,
  } = useSlidingIndicator<IssueCategoryCode>(selectedCategory, [
    hygieneExpanded,
    locale,
    data.categories.length,
  ]);

  const renderRailItem = (cat: IssueCategoryMeta) => {
    const isActive = railActiveKey === cat.code;
    const isIconFilled = railSettledKey === cat.code;
    const isZero = cat.count === 0;
    const isError = cat.severity === "error";
    const isInfo = cat.severity === "info";
    const itemProps = getRailItemProps(cat.code, { optimistic: false });

    return (
      <button
        key={cat.code}
        type="button"
        {...itemProps}
        onClick={() => {
          clearRailHover();
          handleSelectCategory(cat.code);
        }}
        aria-current={isActive ? "true" : undefined}
        className={cn(
          "relative z-10 w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-md text-left text-[13px] select-none transition-colors",
          "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
          isActive
            ? "text-primary font-semibold duration-150 delay-80"
            : isZero
              ? "text-muted-foreground/75 hover:text-foreground duration-150 delay-0"
              : "text-foreground hover:text-foreground duration-150 delay-0"
        )}
      >
        <div className="flex items-center gap-2 min-w-0">
          {isZero ? (
            <CheckCircleIcon
              filled={isIconFilled}
              className="size-3.5 text-[var(--status-success)] shrink-0"
              aria-hidden="true"
            />
          ) : isError ? (
            <ErrorCircleIcon
              filled={isIconFilled}
              className="size-3.5 text-destructive shrink-0"
              aria-hidden="true"
            />
          ) : isInfo ? (
            <InfoIcon
              filled={isIconFilled}
              className="size-3.5 text-muted-foreground shrink-0"
              aria-hidden="true"
            />
          ) : (
            <WarningIcon
              filled={isIconFilled}
              className="size-3.5 text-[var(--status-warning)] shrink-0"
              aria-hidden="true"
            />
          )}
          <span className="truncate">{isEn ? cat.titleEn : cat.titleBn}</span>
        </div>

        <span
          className={cn(
            "inline-flex h-5 min-w-7 items-center justify-end rounded-sm px-1.5 font-mono text-[11px] font-semibold tabular-nums shrink-0",
            isZero
              ? "bg-muted text-muted-foreground"
              : isError
                ? "bg-destructive/15 text-destructive"
                : isInfo
                  ? "bg-muted text-foreground"
                  : "bg-[var(--status-warning-bg)] text-[var(--status-warning)] border border-[var(--status-warning-border)]"
          )}
        >
          {fmt(cat.count)}
        </span>
      </button>
    );
  };

  return (
    <div className="command-sheet flex flex-col flex-1 min-h-0">
      {/* Top Command Sheet Header Strip */}
      <div className="command-sheet-header shrink-0">
        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 min-w-0">
          <h1 className="text-base sm:text-[17px] font-semibold text-foreground leading-snug">
            {isEn ? "Issues Workbench" : "সমস্যা কেন্দ্র"}
          </h1>

          {data.summary.urgentCount === 0 ? (
            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="inline-flex items-center gap-1.5 h-6 px-2 rounded-sm border border-[var(--status-success-border)] bg-[var(--status-success-bg)] text-[var(--status-success)] text-xs font-medium">
                <span
                  aria-hidden="true"
                  className="size-1.5 rounded-full bg-[var(--status-success-dot)]"
                />
                {isEn ? "All report checks passed" : "রিপোর্টের জন্য প্রস্তুত"}
              </span>
              {data.summary.infoCount > 0 && (
                <span className="inline-flex items-center gap-1.5 h-6 px-2 rounded-sm border border-border bg-muted/50 text-muted-foreground text-xs font-medium font-mono tabular-nums">
                  <span
                    aria-hidden="true"
                    className="size-1.5 rounded-full bg-[var(--status-warning-dot)]"
                  />
                  {isEn
                    ? `${data.summary.infoCount} optional hygiene`
                    : `${fmt(data.summary.infoCount)}টি ঐচ্ছিক মানোন্নয়ন`}
                </span>
              )}
            </div>
          ) : (
            <div className="flex items-center gap-1.5 flex-wrap">
              {data.summary.errorCount > 0 && (
                <span className="inline-flex items-center gap-1.5 h-6 px-2 rounded-sm border border-destructive/40 bg-destructive/10 text-destructive text-xs font-medium font-mono tabular-nums">
                  <span
                    aria-hidden="true"
                    className="size-1.5 rounded-full bg-destructive"
                  />
                  {isEn
                    ? `${data.summary.errorCount} error(s)`
                    : `${fmt(data.summary.errorCount)}টি ত্রুটি`}
                </span>
              )}
              {data.summary.warningCount > 0 && (
                <span className="inline-flex items-center gap-1.5 h-6 px-2 rounded-sm border border-[var(--status-warning-border)] bg-[var(--status-warning-bg)] text-[var(--status-warning)] text-xs font-medium font-mono tabular-nums">
                  <span
                    aria-hidden="true"
                    className="size-1.5 rounded-full bg-[var(--status-warning)]"
                  />
                  {isEn
                    ? `${data.summary.warningCount} warning(s)`
                    : `${fmt(data.summary.warningCount)}টি সতর্কতা`}
                </span>
              )}
            </div>
          )}
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={isRefreshing}
            onClick={() => void reloadWorkbench()}
          >
            <RefreshIcon
              className={cn("size-3.5", isRefreshing && "animate-spin")}
            />
            {isEn ? "Refresh" : "রিফ্রেশ"}
          </Button>
          <Button
            size="sm"
            variant={data.summary.urgentCount === 0 ? "default" : "outline"}
            render={<Link href="/reports" />}
            nativeButton={false}
          >
            <FileTextIcon className="size-3.5" />
            {isEn ? "Reports" : "রিপোর্ট কেন্দ্র"}
          </Button>
        </div>
      </div>

      {/* Flush Master-Detail Body */}
      <div className="flex flex-col lg:flex-row flex-1 min-h-0">
        {/* Left Category Rail */}
        <aside
          aria-label={isEn ? "Issue categories" : "সমস্যার বিভাগসমূহ"}
          className="w-full lg:w-72 xl:w-80 shrink-0 border-b lg:border-b-0 lg:border-r border-border bg-sidebar overflow-y-auto overflow-x-hidden p-2.5"
        >
          <div
            ref={setRailContainer}
            className="relative isolate"
            onPointerLeave={clearRailHover}
          >
            {/* Subtle gliding hover pill */}
            <AnimatePresence>
              {railHoverRect && (
                <SlidingPill
                  key="rail-hover"
                  rect={railHoverRect}
                  ready={railHoverReady}
                  transition={SPRING_HOVER}
                  className="rounded-md bg-sidebar-accent/70 will-change-auto"
                />
              )}
            </AnimatePresence>

            {/* Single persistent solid Heritage Pine active pill */}
            <SlidingPill
              key="rail-active"
              rect={railActiveRect}
              ready={railActiveReady}
              transition={SPRING_GLIDE}
              className="rounded-md bg-primary/15 will-change-auto"
            />

            <div className="relative z-10 space-y-3">
              {/* Errors */}
              <div className="space-y-1">
                <div
                  onPointerEnter={clearRailHover}
                  className="flex items-center justify-between gap-2 px-2.5 py-1 text-xs font-semibold text-destructive"
                >
                  <span>{isEn ? "Errors (Export Blockers)" : "ত্রুটি (এক্সপোর্ট বাধা)"}</span>
                  <span className="inline-flex h-5 min-w-7 items-center justify-end px-1.5 font-mono text-[11px] font-semibold tabular-nums shrink-0">
                    {fmt(data.summary.errorCount)}
                  </span>
                </div>
                {errorCategories.map(renderRailItem)}
              </div>

              {/* Warnings */}
              <div className="space-y-1 pt-2 border-t border-border/70">
                <div
                  onPointerEnter={clearRailHover}
                  className="flex items-center justify-between gap-2 px-2.5 py-1 text-xs font-semibold text-[var(--status-warning)]"
                >
                  <span>{isEn ? "Warnings (Readiness)" : "সতর্কতা (রিপোর্ট প্রস্তুতি)"}</span>
                  <span className="inline-flex h-5 min-w-7 items-center justify-end px-1.5 font-mono text-[11px] font-semibold tabular-nums shrink-0">
                    {fmt(data.summary.warningCount)}
                  </span>
                </div>
                {warningCategories.map(renderRailItem)}
              </div>

              {/* Collapsible Info / Data Hygiene */}
              <div className="space-y-1 pt-2 border-t border-border/70">
                <button
                  type="button"
                  onPointerEnter={clearRailHover}
                  onClick={() => {
                    clearRailHover();
                    setHygieneExpanded((prev) => !prev);
                  }}
                  aria-expanded={hygieneExpanded}
                  className="w-full flex items-center justify-between gap-2 px-2.5 py-1 rounded-md text-xs font-semibold text-muted-foreground hover:text-foreground hover:bg-muted/50 transition-colors"
                >
                  <span className="inline-flex items-center gap-1.5">
                    {hygieneExpanded ? (
                      <ChevronDownIcon className="size-3.5" />
                    ) : (
                      <ChevronRightIcon className="size-3.5" />
                    )}
                    {isEn ? "Data Hygiene (Optional)" : "ঐচ্ছিক ডাটা মানোন্নয়ন"}
                  </span>
                  <span className="inline-flex h-5 min-w-7 items-center justify-end px-1.5 font-mono text-[11px] font-semibold tabular-nums shrink-0">
                    {fmt(data.summary.infoCount)}
                  </span>
                </button>
                {hygieneExpanded && (
                  <div className="space-y-1 pt-0.5">
                    {infoCategories.map(renderRailItem)}
                  </div>
                )}
              </div>
            </div>
          </div>
        </aside>

        {/* Right In-Place Fixer Pane */}
        <section className="flex-1 min-w-0 overflow-y-auto bg-card p-3 sm:p-4 space-y-3">
          {activeCategoryMeta && (
            <>
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2 pb-3 border-b border-border">
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h2 className="text-base font-semibold text-foreground">
                      {isEn
                        ? activeCategoryMeta.titleEn
                        : activeCategoryMeta.titleBn}
                    </h2>
                    <Badge
                      variant={
                        activeCategoryMeta.severity === "error"
                          ? "destructive"
                          : "secondary"
                      }
                      className="font-mono tabular-nums text-xs"
                    >
                      {activeCategoryMeta.severity === "error"
                        ? isEn
                          ? `Error · ${activeCategoryMeta.count}`
                          : `ত্রুটি · ${fmt(activeCategoryMeta.count)}`
                        : activeCategoryMeta.severity === "warning"
                          ? isEn
                            ? `Warning · ${activeCategoryMeta.count}`
                            : `সতর্কতা · ${fmt(activeCategoryMeta.count)}`
                          : isEn
                            ? `Info · ${activeCategoryMeta.count}`
                            : `তথ্য · ${fmt(activeCategoryMeta.count)}`}
                    </Badge>
                  </div>
                  <p className="text-xs sm:text-sm text-muted-foreground mt-1">
                    {isEn
                      ? activeCategoryMeta.descEn
                      : activeCategoryMeta.descBn}
                  </p>
                </div>
              </div>

              <IssueCategoryFixer
                key={activeCategoryMeta.code}
                category={activeCategoryMeta.code}
                data={data}
                isEn={isEn}
                mode="full"
                onResolved={handleResolved}
                nextCategoryLabel={
                  nextUnresolvedCategory
                    ? isEn
                      ? nextUnresolvedCategory.titleEn
                      : nextUnresolvedCategory.titleBn
                    : undefined
                }
                onNextCategory={
                  nextUnresolvedCategory
                    ? () => handleSelectCategory(nextUnresolvedCategory.code)
                    : undefined
                }
              />
            </>
          )}
        </section>
      </div>
    </div>
  );
}
