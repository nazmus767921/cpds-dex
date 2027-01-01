"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import {
  ArrowLeftIcon,
  CheckCircleIcon,
  ChevronRightIcon,
  ErrorCircleIcon,
  ExternalLinkIcon,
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
import type { IssueCategoryMeta, IssuesWorkbenchPayload } from "../types";

export function QuickFixSheet() {
  const { locale } = useI18n();
  const isEn = locale === "en";
  const fmt = (val: number | string) => (isEn ? String(val) : enToBnDigits(val));

  const {
    quickFixOpen,
    setQuickFixOpen,
    quickFixCategory,
    setQuickFixCategory,
    refreshIssues,
    refreshNonce,
  } = useIssues();

  const [data, setData] = useState<IssuesWorkbenchPayload | null>(null);
  const [loading, setLoading] = useState(false);
  const reqIdRef = useRef(0);

  const loadData = useCallback(async () => {
    const reqId = ++reqIdRef.current;
    setLoading(true);
    try {
      const res = await getIssuesWorkbenchAction();
      if (reqId === reqIdRef.current && res.success) {
        setData(res.data);
      }
    } finally {
      if (reqId === reqIdRef.current) {
        setLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    if (quickFixOpen) {
      void loadData();
    }
  }, [quickFixOpen, refreshNonce, loadData]);

  const handleResolved = async () => {
    await refreshIssues({ syncRouter: true });
  };

  const nextUnresolvedCategory = data?.categories.find(
    (c) =>
      c.code !== quickFixCategory &&
      (c.severity === "error" || c.severity === "warning") &&
      c.count > 0
  );

  const activeCategoryMeta = data?.categories.find(
    (c) => c.code === quickFixCategory
  );

  const urgentCategories =
    data?.categories.filter(
      (c) => (c.severity === "error" || c.severity === "warning") && c.count > 0
    ) ?? [];
  const infoCategories =
    data?.categories.filter((c) => c.severity === "info" && c.count > 0) ?? [];

  const renderCategoryRow = (cat: IssueCategoryMeta) => {
    const isError = cat.severity === "error";
    const isInfo = cat.severity === "info";

    return (
      <button
        key={cat.code}
        type="button"
        onClick={() => setQuickFixCategory(cat.code)}
        className={cn(
          "w-full flex items-center justify-between gap-3 px-3 py-2.5 text-left rounded-md border border-border bg-card hover:bg-muted/50 transition-colors",
          "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        )}
      >
        <div className="flex items-start gap-2.5 min-w-0">
          {isError ? (
            <ErrorCircleIcon
              className="size-4 text-destructive shrink-0 mt-0.5"
              aria-hidden="true"
            />
          ) : isInfo ? (
            <InfoIcon
              className="size-4 text-muted-foreground shrink-0 mt-0.5"
              aria-hidden="true"
            />
          ) : (
            <WarningIcon
              className="size-4 text-[var(--status-warning)] shrink-0 mt-0.5"
              aria-hidden="true"
            />
          )}
          <div className="min-w-0">
            <p className="text-sm font-medium text-foreground truncate">
              {isEn ? cat.titleEn : cat.titleBn}
            </p>
            <p className="text-xs text-muted-foreground line-clamp-1">
              {isEn ? cat.descEn : cat.descBn}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-1.5 shrink-0">
          <Badge
            variant={isError ? "destructive" : "secondary"}
            className="font-mono tabular-nums text-xs"
          >
            {fmt(cat.count)}
          </Badge>
          <ChevronRightIcon className="size-3.5 text-muted-foreground" />
        </div>
      </button>
    );
  };

  return (
    <Sheet open={quickFixOpen} onOpenChange={setQuickFixOpen}>
      <SheetContent
        side="right"
        showCloseButton
        className="w-full data-[side=right]:w-[95vw] data-[side=right]:sm:max-w-3xl p-0 flex flex-col"
      >
        <SheetHeader className="pr-12">
          <div className="flex items-center gap-2">
            {quickFixCategory && (
              <Button
                type="button"
                variant="ghost"
                size="icon-xs"
                onClick={() => setQuickFixCategory(null)}
                aria-label={isEn ? "Back to all issues" : "সব সমস্যায় ফিরুন"}
              >
                <ArrowLeftIcon className="size-3.5" />
              </Button>
            )}
            <SheetTitle className="text-base font-semibold text-foreground">
              {activeCategoryMeta
                ? isEn
                  ? activeCategoryMeta.titleEn
                  : activeCategoryMeta.titleBn
                : isEn
                  ? "Quick-Fix Issues"
                  : "দ্রুত সমস্যা সমাধান"}
            </SheetTitle>
            {!activeCategoryMeta && data && (
              <Badge
                variant={
                  data.summary.errorCount > 0 ? "destructive" : "secondary"
                }
                className="font-mono tabular-nums text-xs"
              >
                {fmt(data.summary.urgentCount)}
              </Badge>
            )}
          </div>
          <SheetDescription className="text-xs text-muted-foreground">
            {activeCategoryMeta
              ? isEn
                ? activeCategoryMeta.descEn
                : activeCategoryMeta.descBn
              : isEn
                ? "Fix report-readiness issues right here without leaving your current page. (Alt+I)"
                : "বর্তমান পেজ না ছেড়েই এখান থেকে সরাসরি সমস্যা সমাধান করুন। (Alt+I)"}
          </SheetDescription>
        </SheetHeader>

        <div className="flex-1 overflow-y-auto px-5 py-4 space-y-4">
          {loading && !data ? (
            <div className="space-y-2.5">
              {[1, 2, 3, 4].map((i) => (
                <Skeleton key={i} className="h-14 w-full rounded-md" />
              ))}
            </div>
          ) : data && quickFixCategory ? (
            <IssueCategoryFixer
              key={quickFixCategory}
              category={quickFixCategory}
              data={data}
              isEn={isEn}
              mode="compact"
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
                  ? () => setQuickFixCategory(nextUnresolvedCategory.code)
                  : undefined
              }
            />
          ) : data ? (
            <>
              {urgentCategories.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-8 px-4 text-center rounded-md border border-border bg-card">
                  <CheckCircleIcon
                    className="size-8 text-[var(--status-success)] mb-2"
                    aria-hidden="true"
                  />
                  <p className="text-sm font-semibold text-foreground">
                    {isEn
                      ? "All report-readiness checks passed"
                      : "সব রিপোর্ট প্রস্তুতি যাচাই সম্পন্ন"}
                  </p>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    {isEn
                      ? "No errors or warnings remaining. Ready to export."
                      : "কোনো ত্রুটি বা সতর্কতা নেই। রিপোর্ট এক্সপোর্টের জন্য প্রস্তুত।"}
                  </p>
                </div>
              ) : (
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <h3 className="text-xs font-semibold text-muted-foreground">
                      {isEn
                        ? "Report Readiness (Errors & Warnings)"
                        : "রিপোর্ট প্রস্তুতি (ত্রুটি ও সতর্কতা)"}
                    </h3>
                    <Button
                      type="button"
                      variant="ghost"
                      size="xs"
                      disabled={loading}
                      onClick={() => void loadData()}
                    >
                      <RefreshIcon
                        className={cn("size-3", loading && "animate-spin")}
                      />
                      {isEn ? "Refresh" : "রিফ্রেশ"}
                    </Button>
                  </div>
                  {urgentCategories.map(renderCategoryRow)}
                </div>
              )}

              {infoCategories.length > 0 && (
                <div className="space-y-2 pt-2 border-t border-border">
                  <h3 className="text-xs font-semibold text-muted-foreground">
                    {isEn
                      ? "Optional Data Hygiene"
                      : "ঐচ্ছিক ডাটা মানোন্নয়ন"}
                  </h3>
                  {infoCategories.map(renderCategoryRow)}
                </div>
              )}
            </>
          ) : null}
        </div>

        <SheetFooter className="flex-row items-center justify-between gap-2 bg-muted/20">
          <Button
            variant="outline"
            size="sm"
            render={
              <Link
                href={
                  quickFixCategory
                    ? `/issues?category=${quickFixCategory}`
                    : "/issues"
                }
                onClick={() => setQuickFixOpen(false)}
              />
            }
            nativeButton={false}
          >
            <ExternalLinkIcon className="size-3.5" />
            {isEn ? "Open full /issues workbench" : "সম্পূর্ণ সমস্যা কেন্দ্র খুলুন"}
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => setQuickFixOpen(false)}
          >
            {isEn ? "Close" : "বন্ধ করুন"}
          </Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}
