import React from "react";
import { Badge } from "@/components/ui/badge";

interface AuditDiffViewerProps {
  beforeState: unknown;
  afterState: unknown;
}

interface DiffItem {
  key: string;
  type: "added" | "removed" | "modified" | "unchanged";
  beforeValue?: unknown;
  afterValue?: unknown;
}

export function computeObjectDiff(before: unknown, after: unknown): DiffItem[] {
  const isBeforeObj = before !== null && typeof before === "object" && !Array.isArray(before);
  const isAfterObj = after !== null && typeof after === "object" && !Array.isArray(after);

  if (!isBeforeObj && !isAfterObj) {
    if (before === after) return [];
    return [{ key: "value", type: "modified", beforeValue: before, afterValue: after }];
  }

  const beforeMap = (isBeforeObj ? before : {}) as Record<string, unknown>;
  const afterMap = (isAfterObj ? after : {}) as Record<string, unknown>;

  const allKeys = Array.from(new Set([...Object.keys(beforeMap), ...Object.keys(afterMap)]));
  const diffs: DiffItem[] = [];

  for (const k of allKeys) {
    const hasBefore = k in beforeMap;
    const hasAfter = k in afterMap;

    if (hasBefore && !hasAfter) {
      diffs.push({ key: k, type: "removed", beforeValue: beforeMap[k] });
    } else if (!hasBefore && hasAfter) {
      diffs.push({ key: k, type: "added", afterValue: afterMap[k] });
    } else {
      const bVal = JSON.stringify(beforeMap[k]);
      const aVal = JSON.stringify(afterMap[k]);
      if (bVal !== aVal) {
        diffs.push({
          key: k,
          type: "modified",
          beforeValue: beforeMap[k],
          afterValue: afterMap[k],
        });
      }
    }
  }

  return diffs;
}

export function AuditDiffViewer({ beforeState, afterState }: AuditDiffViewerProps) {
  const diffs = computeObjectDiff(beforeState, afterState);

  if (diffs.length === 0) {
    if (afterState) {
      return (
        <pre className="font-mono text-[11px] text-muted-foreground whitespace-pre-wrap max-w-xs sm:max-w-md truncate">
          {JSON.stringify(afterState)}
        </pre>
      );
    }
    return <span className="text-muted-foreground text-xs">-</span>;
  }

  return (
    <details className="group cursor-pointer">
      <summary className="text-[11px] font-mono text-foreground/80 hover:text-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring rounded flex items-center gap-1.5 flex-wrap">
        {diffs.slice(0, 3).map((d) => (
          <span key={d.key} className="inline-flex items-center gap-1">
            {d.type === "added" && (
              <Badge variant="outline" className="border-emerald-500/40 text-emerald-600 bg-emerald-500/10 text-[10px] px-1 py-0">
                +{d.key}
              </Badge>
            )}
            {d.type === "removed" && (
              <Badge variant="outline" className="border-rose-500/40 text-rose-600 bg-rose-500/10 text-[10px] px-1 py-0">
                -{d.key}
              </Badge>
            )}
            {d.type === "modified" && (
              <Badge variant="outline" className="border-amber-500/40 text-amber-600 bg-amber-500/10 text-[10px] px-1 py-0">
                Δ {d.key}
              </Badge>
            )}
          </span>
        ))}
        {diffs.length > 3 && (
          <span className="text-muted-foreground text-[10px]">+{diffs.length - 3}টি</span>
        )}
      </summary>

      <div className="mt-2 space-y-1.5 rounded-md bg-muted/40 p-2.5 text-[11px] font-mono border border-border max-h-48 overflow-y-auto">
        {diffs.map((d) => (
          <div key={d.key} className="flex items-start gap-2 border-b border-border/40 pb-1 last:border-0 last:pb-0">
            <span className="font-semibold shrink-0 text-foreground">{d.key}:</span>
            <div className="flex-1 break-all">
              {d.type === "added" && (
                <span className="text-emerald-600 font-medium">
                  {typeof d.afterValue === "object" ? JSON.stringify(d.afterValue) : String(d.afterValue)}
                </span>
              )}
              {d.type === "removed" && (
                <span className="text-rose-600 line-through">
                  {typeof d.beforeValue === "object" ? JSON.stringify(d.beforeValue) : String(d.beforeValue)}
                </span>
              )}
              {d.type === "modified" && (
                <span className="flex items-center gap-1.5 flex-wrap">
                  <span className="text-muted-foreground line-through">
                    {typeof d.beforeValue === "object" ? JSON.stringify(d.beforeValue) : String(d.beforeValue)}
                  </span>
                  <span className="text-muted-foreground">→</span>
                  <span className="text-amber-600 font-medium">
                    {typeof d.afterValue === "object" ? JSON.stringify(d.afterValue) : String(d.afterValue)}
                  </span>
                </span>
              )}
            </div>
          </div>
        ))}
      </div>
    </details>
  );
}
