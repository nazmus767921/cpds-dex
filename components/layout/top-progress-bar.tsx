"use client";

import { useEffect, useState, useTransition } from "react";
import { usePathname, useSearchParams } from "next/navigation";

export function TopProgressBar() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [progress, setProgress] = useState(0);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    // Navigation completed or search params changed
    if (visible) {
      setProgress(100);
      const timer = setTimeout(() => {
        setVisible(false);
        setProgress(0);
      }, 250);
      return () => clearTimeout(timer);
    }
  }, [pathname, searchParams]);

  useEffect(() => {
    let interval: NodeJS.Timeout | null = null;

    function startProgress() {
      setVisible(true);
      setProgress(25);
      if (interval) clearInterval(interval);
      interval = setInterval(() => {
        setProgress((prev) => {
          if (prev >= 88) {
            return prev;
          }
          if (prev < 60) return prev + 12;
          return prev + 4;
        });
      }, 150);
    }

    function completeProgress() {
      if (interval) clearInterval(interval);
      setProgress(100);
      setTimeout(() => {
        setVisible(false);
        setProgress(0);
      }, 250);
    }

    function handleAnchorClick(e: MouseEvent) {
      if (e.defaultPrevented) return;
      if (e.button !== 0) return; // Only main left click
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;

      const target = (e.target as HTMLElement).closest("a");
      if (!target || !target.href) return;
      if (target.target && target.target !== "_self") return;
      if (target.hasAttribute("download")) return;

      const url = new URL(target.href, window.location.href);
      if (url.origin !== window.location.origin) return;

      // Don't trigger for hash-only jumps on the same page
      if (url.pathname === window.location.pathname && url.search === window.location.search && url.hash !== window.location.hash) {
        return;
      }

      // If navigating to a different page or query
      if (url.pathname !== window.location.pathname || url.search !== window.location.search) {
        startProgress();
      }
    }

    window.addEventListener("click", handleAnchorClick, true);
    window.addEventListener("top-bar-start", startProgress);
    window.addEventListener("top-bar-done", completeProgress);

    return () => {
      window.removeEventListener("click", handleAnchorClick, true);
      window.removeEventListener("top-bar-start", startProgress);
      window.removeEventListener("top-bar-done", completeProgress);
      if (interval) clearInterval(interval);
    };
  }, []);

  if (!visible && progress === 0) return null;

  return (
    <div
      role="progressbar"
      aria-label="পৃষ্ঠা লোড হচ্ছে (Loading page)"
      aria-valuenow={progress}
      aria-valuemin={0}
      aria-valuemax={100}
      className="fixed top-0 left-0 right-0 z-50 h-[2.5px] pointer-events-none bg-transparent"
    >
      <div
        className="h-full bg-primary transition-[width,opacity] duration-200 ease-out"
        style={{
          width: `${progress}%`,
          opacity: visible ? 1 : 0,
        }}
      />
    </div>
  );
}
