"use client";

import * as React from "react";
import { motion, type Transition } from "motion/react";
import { cn } from "@/lib/utils";
import { SPRING_GLIDE, SPRING_HOVER, EXIT_SUBTLE } from "@/lib/motion";

export interface SlidingRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

function findSlidingTarget(
  container: HTMLElement | null,
  key: string | null
): HTMLElement | null {
  if (!container || key == null) return null;
  const escaped =
    typeof CSS !== "undefined" && typeof CSS.escape === "function"
      ? CSS.escape(key)
      : key.replace(/["\\]/g, "\\$&");
  return container.querySelector<HTMLElement>(`[data-sliding-key="${escaped}"]`);
}

function measureRelativeRect(
  container: HTMLElement | null,
  target: HTMLElement | null
): SlidingRect | null {
  if (!container || !target) return null;
  const containerRect = container.getBoundingClientRect();
  const targetRect = target.getBoundingClientRect();
  if (targetRect.width === 0 && targetRect.height === 0) return null;
  return {
    x: targetRect.left - containerRect.left + container.scrollLeft,
    y: targetRect.top - containerRect.top + container.scrollTop,
    width: targetRect.width,
    height: targetRect.height,
  };
}

function rectsEqual(a: SlidingRect | null, b: SlidingRect | null): boolean {
  if (a === b) return true;
  if (!a || !b) return false;
  return (
    Math.abs(a.x - b.x) < 0.5 &&
    Math.abs(a.y - b.y) < 0.5 &&
    Math.abs(a.width - b.width) < 0.5 &&
    Math.abs(a.height - b.height) < 0.5
  );
}

/**
 * Tracks a single persistent sliding pill inside a shared `relative` container.
 * Items simply opt in with `data-sliding-key={key}` (via `getItemProps(key)`),
 * and the container element is measured via `getBoundingClientRect`
 * (scroll-aware) so the pill glides continuously across dividers, nested
 * wrappers, and every item in between. Supports optimistic updates on click so
 * route transitions start sliding instantly.
 */
export function useSlidingIndicator<T extends string = string>(
  activeKey: T | null | undefined,
  recomputeDeps: React.DependencyList = []
) {
  const [containerEl, setContainerEl] = React.useState<HTMLDivElement | null>(
    null
  );
  const [optimisticKey, setOptimisticKey] = React.useState<T | null>(null);
  const [hoveredKey, setHoveredKey] = React.useState<T | null>(null);
  const [activeRect, setActiveRect] = React.useState<SlidingRect | null>(null);
  const [hoverRect, setHoverRect] = React.useState<SlidingRect | null>(null);
  const [hasPositionedActive, setHasPositionedActive] = React.useState(false);
  const [hasPositionedHover, setHasPositionedHover] = React.useState(false);
  const [settledActiveKey, setSettledActiveKey] = React.useState<T | null>(
    activeKey ?? null
  );
  const prevActiveRectRef = React.useRef<SlidingRect | null>(null);
  const prevHoverRectRef = React.useRef<SlidingRect | null>(null);
  const prevMeasuredActiveKeyRef = React.useRef<T | null>(null);

  // Sync optimistic override whenever the authoritative route/value changes.
  const prevActiveKeyRef = React.useRef(activeKey);
  React.useEffect(() => {
    if (prevActiveKeyRef.current !== activeKey) {
      prevActiveKeyRef.current = activeKey;
      setOptimisticKey(null);
    }
  }, [activeKey]);

  const effectiveActiveKey = optimisticKey ?? activeKey ?? null;

  // Delay flipping `settledActiveKey` until the sliding pill arrives (~160ms)
  // so filled icons never flash dark on a light background before the pill lands.
  React.useEffect(() => {
    if (effectiveActiveKey == null) {
      setSettledActiveKey(null);
      return;
    }
    if (settledActiveKey === effectiveActiveKey) return;
    if (prevActiveRectRef.current === null) {
      setSettledActiveKey(effectiveActiveKey);
      return;
    }
    // Clear the previous item's settled state immediately while the pill travels.
    setSettledActiveKey(null);
    const timer = window.setTimeout(() => {
      setSettledActiveKey(effectiveActiveKey);
    }, 100);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [effectiveActiveKey]);

  const measureActive = React.useCallback(() => {
    const target = findSlidingTarget(containerEl, effectiveActiveKey);
    const next = measureRelativeRect(containerEl, target);
    const hadPrev = prevActiveRectRef.current !== null;
    const keyChanged = prevMeasuredActiveKeyRef.current !== effectiveActiveKey;
    prevMeasuredActiveKeyRef.current = effectiveActiveKey;
    prevActiveRectRef.current = next;
    setActiveRect((prev) => (rectsEqual(prev, next) ? prev : next));
    setHasPositionedActive(hadPrev && next !== null && keyChanged);
  }, [containerEl, effectiveActiveKey]);

  const measureHover = React.useCallback(() => {
    if (hoveredKey == null || hoveredKey === effectiveActiveKey) {
      prevHoverRectRef.current = null;
      setHoverRect(null);
      setHasPositionedHover(false);
      return;
    }
    const target = findSlidingTarget(containerEl, hoveredKey);
    const next = measureRelativeRect(containerEl, target);
    const hadPrev = prevHoverRectRef.current !== null;
    prevHoverRectRef.current = next;
    setHoverRect((prev) => (rectsEqual(prev, next) ? prev : next));
    setHasPositionedHover(hadPrev && next !== null);
  }, [containerEl, hoveredKey, effectiveActiveKey]);

  // Measure on active/deps change.
  React.useLayoutEffect(() => {
    measureActive();
    const raf = window.requestAnimationFrame(measureActive);
    return () => window.cancelAnimationFrame(raf);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [measureActive, ...recomputeDeps]);

  // Measure hover target on pointer/focus change.
  React.useLayoutEffect(() => {
    measureHover();
  }, [measureHover]);

  // Keep pill locked on container resize (e.g. sidebar collapse or window resize).
  React.useEffect(() => {
    if (!containerEl || typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(() => {
      measureActive();
      if (hoveredKey != null) {
        measureHover();
      }
    });
    observer.observe(containerEl);
    return () => observer.disconnect();
  }, [containerEl, measureActive, measureHover, hoveredKey]);

  const clearHover = React.useCallback(() => {
    setHoveredKey(null);
  }, []);

  const getItemProps = React.useCallback(
    (key: T, options?: { optimistic?: boolean }) => ({
      "data-sliding-key": key,
      onPointerEnter: () => setHoveredKey(key),
      onFocus: () => setHoveredKey(key),
      onClick:
        options?.optimistic === false
          ? undefined
          : () => {
              setOptimisticKey(key);
            },
    }),
    []
  );

  return {
    setContainer: setContainerEl,
    activeKey: effectiveActiveKey,
    settledActiveKey,
    hoveredKey,
    activeRect,
    hoverRect,
    hasPositionedActive,
    hasPositionedHover,
    setOptimisticKey,
    clearHover,
    getItemProps,
    measureActive,
  };
}

/**
 * Legacy lightweight hover tracker for any component still using layoutId.
 */
export function useSlidingHover<T extends string = string>() {
  const [hoveredId, setHoveredId] = React.useState<T | null>(null);

  const clearHover = React.useCallback(() => {
    setHoveredId(null);
  }, []);

  const getHoverProps = React.useCallback(
    (id: T) => ({
      onPointerEnter: () => setHoveredId(id),
      onFocus: () => setHoveredId(id),
    }),
    []
  );

  return { hoveredId, setHoveredId, clearHover, getHoverProps };
}

interface SlidingPillProps {
  rect: SlidingRect | null;
  ready: boolean;
  className?: string;
  transition?: Transition;
  instant?: boolean;
}

/**
 * Single persistent sliding background pill rendered inside a `relative`
 * container behind all items (`z-0`). Smoothly translates and resizes across
 * every item and divider in between without clipping.
 */
export function SlidingPill({
  rect,
  ready,
  className,
  transition = SPRING_GLIDE,
  instant = false,
}: SlidingPillProps) {
  if (!rect) return null;

  return (
    <motion.div
      aria-hidden="true"
      initial={false}
      animate={{
        opacity: 1,
        x: rect.x,
        y: rect.y,
        width: rect.width,
        height: rect.height,
      }}
      exit={{ opacity: 0, transition: EXIT_SUBTLE }}
      transition={instant || !ready ? { duration: 0 } : transition}
      className={cn(
        "pointer-events-none absolute top-0 left-0 z-0 will-change-transform",
        className
      )}
    />
  );
}

interface SlidingActiveHighlightProps {
  layoutId: string;
  className?: string;
  edge?: "left" | "bottom" | "none";
  edgeClassName?: string;
  transition?: Transition;
}

export function SlidingActiveHighlight({
  layoutId,
  className,
  edge = "none",
  edgeClassName,
  transition = SPRING_GLIDE,
}: SlidingActiveHighlightProps) {
  return (
    <motion.span
      layoutId={layoutId}
      transition={transition}
      aria-hidden="true"
      className={cn("pointer-events-none absolute inset-0 z-0", className)}
    >
      {edge === "left" && (
        <span
          className={cn(
            "absolute left-0 top-1.5 bottom-1.5 w-0.5 rounded-r-full bg-primary",
            edgeClassName
          )}
        />
      )}
      {edge === "bottom" && (
        <span
          className={cn(
            "absolute inset-x-0 bottom-0 h-0.5 bg-primary",
            edgeClassName
          )}
        />
      )}
    </motion.span>
  );
}

interface SlidingHoverHighlightProps {
  layoutId: string;
  className?: string;
  transition?: Transition;
}

export function SlidingHoverHighlight({
  layoutId,
  className,
  transition = SPRING_HOVER,
}: SlidingHoverHighlightProps) {
  return (
    <motion.span
      layoutId={layoutId}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0, transition: EXIT_SUBTLE }}
      transition={transition}
      aria-hidden="true"
      className={cn("pointer-events-none absolute inset-0 z-0", className)}
    />
  );
}
