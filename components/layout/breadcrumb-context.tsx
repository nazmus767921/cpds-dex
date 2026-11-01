"use client";

import React, { createContext, useContext, useState, useCallback, useMemo } from "react";

interface BreadcrumbContextValue {
  titles: Record<string, string>;
  setBreadcrumbTitle: (segmentOrPath: string, title: string) => void;
}

const BreadcrumbContext = createContext<BreadcrumbContextValue>({
  titles: {},
  setBreadcrumbTitle: () => {},
});

export function BreadcrumbProvider({ children }: { children: React.ReactNode }) {
  const [titles, setTitles] = useState<Record<string, string>>({});

  const setBreadcrumbTitle = useCallback((key: string, title: string) => {
    setTitles((prev) => {
      if (prev[key] === title) return prev;
      return { ...prev, [key]: title };
    });
  }, []);

  const value = useMemo(() => ({ titles, setBreadcrumbTitle }), [titles, setBreadcrumbTitle]);

  return (
    <BreadcrumbContext.Provider value={value}>
      {children}
    </BreadcrumbContext.Provider>
  );
}

export function useBreadcrumb() {
  return useContext(BreadcrumbContext);
}

export function SetBreadcrumbTitle({
  title,
  segment,
}: {
  title: string;
  segment?: string;
}) {
  const { setBreadcrumbTitle } = useBreadcrumb();

  React.useEffect(() => {
    if (title) {
      setBreadcrumbTitle(segment || "detail", title);
    }
  }, [title, segment, setBreadcrumbTitle]);

  return null;
}
