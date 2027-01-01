"use client";

import Link from "next/link";
import { ErrorCircleIcon, WarningIcon } from "@/lib/icons";
import { cn } from "@/lib/utils";
import { useI18n } from "@/lib/i18n";
import { enToBnDigits } from "@/domain/reports/badge-type-mapper";
import { useIssues } from "./issues-provider";
import type { IssueRouteScope } from "../types";

export interface RouteIssueStripProps {
  scope: IssueRouteScope;
  className?: string;
}

/**
 * Compact, route-scoped contextual issue strip.
 * Renders nothing when there are zero urgent (error/warning) issues for the given scope.
 * Clicking any chip opens the Quick-Fix Sheet directly on that category without leaving the route.
 */
export function RouteIssueStrip({ scope, className }: RouteIssueStripProps) {
  const { locale } = useI18n();
  const isEn = locale === "en";
  const fmt = (val: number | string) => (isEn ? String(val) : enToBnDigits(val));
  const { summary, openQuickFix } = useIssues();

  if (!summary) return null;

  const relevant = summary.categories.filter(
    (c) =>
      (c.severity === "error" || c.severity === "warning") &&
      c.count > 0 &&
      c.routeScope.includes(scope)
  );

  if (relevant.length === 0) return null;

  const hasError = relevant.some((c) => c.severity === "error");

  return (
    <div
      role="status"
      aria-label={isEn ? "Page data issues" : "এই পাতার ডাটা সমস্যা"}
      className={cn(
        "flex flex-wrap items-center justify-between gap-2 px-3 py-1.5 border-b border-border text-xs",
        hasError
          ? "bg-destructive/5 text-foreground"
          : "bg-[var(--status-warning-bg)]/45 text-foreground",
        className
      )}
    >
      <div className="flex flex-wrap items-center gap-1.5 min-w-0">
        <span
          className={cn(
            "inline-flex items-center gap-1 font-semibold shrink-0",
            hasError ? "text-destructive" : "text-[var(--status-warning)]"
          )}
        >
          {hasError ? (
            <ErrorCircleIcon className="size-3.5" aria-hidden="true" />
          ) : (
            <WarningIcon className="size-3.5" aria-hidden="true" />
          )}
          <span>{isEn ? "Needs attention:" : "মনোযোগ প্রয়োজন:"}</span>
        </span>

        {relevant.map((cat) => {
          const isCatError = cat.severity === "error";
          return (
            <button
              key={cat.code}
              type="button"
              onClick={() => openQuickFix(cat.code)}
              className={cn(
                "inline-flex items-center gap-1.5 h-6 px-2 rounded-sm border text-xs font-medium transition-colors cursor-pointer",
                "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                isCatError
                  ? "border-destructive/40 bg-card text-destructive hover:bg-destructive/10"
                  : "border-[var(--status-warning-border)] bg-card text-foreground hover:bg-muted/60"
              )}
            >
              <span className="truncate max-w-[180px]">
                {isEn ? cat.titleEn : cat.titleBn}
              </span>
              <span className="font-mono tabular-nums font-semibold">
                {fmt(cat.count)}
              </span>
            </button>
          );
        })}
      </div>

      <Link
        href="/issues"
        className="text-xs font-medium text-primary hover:underline shrink-0"
      >
        {isEn ? "All issues →" : "সমস্যা কেন্দ্র →"}
      </Link>
    </div>
  );
}
