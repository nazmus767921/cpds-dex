"use client";

import { useEffect, useRef } from "react";

interface UsePrintShortcutOptions {
  enabled?: boolean;
}

export function isPrintShortcutEvent(event: {
  ctrlKey: boolean;
  metaKey: boolean;
  altKey: boolean;
  shiftKey: boolean;
  repeat?: boolean;
  key: string;
}): boolean {
  return (
    (event.ctrlKey || event.metaKey) &&
    !event.altKey &&
    !event.shiftKey &&
    !event.repeat &&
    event.key.toLowerCase() === "p"
  );
}

/**
 * Intercepts Ctrl+P / Cmd+P on report and group preview pages so operators
 * print the official formatted PDF instead of the browser UI chrome.
 */
export function usePrintShortcut(
  onPrint: () => void,
  options?: UsePrintShortcutOptions
) {
  const enabled = options?.enabled ?? true;
  const onPrintRef = useRef(onPrint);
  useEffect(() => {
    onPrintRef.current = onPrint;
  }, [onPrint]);

  useEffect(() => {
    if (!enabled) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (!isPrintShortcutEvent(event)) {
        return;
      }

      // Do not intercept while a modal/dialog is open on top of the page
      if (
        typeof document !== "undefined" &&
        document.querySelector('[role="dialog"]')
      ) {
        return;
      }

      event.preventDefault();
      onPrintRef.current();
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [enabled]);
}
