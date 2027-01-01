"use client";

import {
  Suspense,
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { usePathname, useRouter } from "next/navigation";
import { getIssuesSummaryAction } from "../actions/issues-actions";
import type { IssueCategoryCode, IssuesSummaryCounts } from "../types";

interface IssuesContextValue {
  summary: IssuesSummaryCounts | null;
  isLoadingSummary: boolean;
  quickFixOpen: boolean;
  quickFixCategory: IssueCategoryCode | null;
  refreshNonce: number;
  openQuickFix: (category?: IssueCategoryCode) => void;
  closeQuickFix: () => void;
  setQuickFixOpen: (open: boolean) => void;
  setQuickFixCategory: (category: IssueCategoryCode | null) => void;
  refreshIssues: (options?: { syncRouter?: boolean }) => Promise<void>;
}

const IssuesContext = createContext<IssuesContextValue | null>(null);

export interface IssuesProviderProps {
  children: ReactNode;
  initialSummary?: IssuesSummaryCounts | null;
  enabled?: boolean;
}

function IssuesRouteSync({
  enabled,
  onRouteChange,
}: {
  enabled: boolean;
  onRouteChange: () => void;
}) {
  const pathname = usePathname();

  useEffect(() => {
    if (!enabled) return;
    onRouteChange();
  }, [pathname, enabled, onRouteChange]);

  return null;
}

export function IssuesProvider({
  children,
  initialSummary = null,
  enabled = true,
}: IssuesProviderProps) {
  const router = useRouter();
  const [summary, setSummary] = useState<IssuesSummaryCounts | null>(
    initialSummary
  );
  const [isLoadingSummary, setIsLoadingSummary] = useState(false);
  const [quickFixOpen, setQuickFixOpen] = useState(false);
  const [quickFixCategory, setQuickFixCategory] =
    useState<IssueCategoryCode | null>(null);
  const [refreshNonce, setRefreshNonce] = useState(0);

  const fetchSummary = useCallback(async () => {
    if (!enabled) return;
    setIsLoadingSummary(true);
    try {
      const res = await getIssuesSummaryAction();
      if (res.success) {
        setSummary(res.data);
      }
    } catch {
      // Silent fallback — keep previous summary
    } finally {
      setIsLoadingSummary(false);
    }
  }, [enabled]);

  // Global keyboard shortcut: Alt+I or Ctrl/Cmd+Shift+I toggles Quick-Fix Sheet
  useEffect(() => {
    if (!enabled) return;
    function handleKeyDown(e: KeyboardEvent) {
      const target = e.target as HTMLElement | null;
      const isEditable =
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.tagName === "SELECT" ||
          target.isContentEditable);

      const isAltI =
        e.altKey &&
        !e.ctrlKey &&
        !e.metaKey &&
        !e.shiftKey &&
        e.key.toLowerCase() === "i";
      const isCmdShiftI =
        (e.ctrlKey || e.metaKey) &&
        e.shiftKey &&
        !e.altKey &&
        e.key.toLowerCase() === "i";

      if (isAltI || isCmdShiftI) {
        if (isEditable && isAltI) return;
        e.preventDefault();
        setQuickFixOpen((prev) => !prev);
      }
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [enabled]);

  const openQuickFix = useCallback((category?: IssueCategoryCode) => {
    setQuickFixCategory(category ?? null);
    setQuickFixOpen(true);
  }, []);

  const closeQuickFix = useCallback(() => {
    setQuickFixOpen(false);
  }, []);

  const refreshIssues = useCallback(
    async (options?: { syncRouter?: boolean }) => {
      await fetchSummary();
      setRefreshNonce((n) => n + 1);
      if (options?.syncRouter !== false) {
        router.refresh();
      }
    },
    [fetchSummary, router]
  );

  const value = useMemo<IssuesContextValue>(
    () => ({
      summary,
      isLoadingSummary,
      quickFixOpen,
      quickFixCategory,
      refreshNonce,
      openQuickFix,
      closeQuickFix,
      setQuickFixOpen,
      setQuickFixCategory,
      refreshIssues,
    }),
    [
      summary,
      isLoadingSummary,
      quickFixOpen,
      quickFixCategory,
      refreshNonce,
      openQuickFix,
      closeQuickFix,
      refreshIssues,
    ]
  );

  return (
    <IssuesContext.Provider value={value}>
      <Suspense fallback={null}>
        <IssuesRouteSync enabled={enabled} onRouteChange={fetchSummary} />
      </Suspense>
      {children}
    </IssuesContext.Provider>
  );
}

export function useIssues(): IssuesContextValue {
  const ctx = useContext(IssuesContext);
  if (!ctx) {
    return {
      summary: null,
      isLoadingSummary: false,
      quickFixOpen: false,
      quickFixCategory: null,
      refreshNonce: 0,
      openQuickFix: () => {},
      closeQuickFix: () => {},
      setQuickFixOpen: () => {},
      setQuickFixCategory: () => {},
      refreshIssues: async () => {},
    };
  }
  return ctx;
}
