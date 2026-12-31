"use client";

import { useState, useEffect, useCallback } from "react";

export type TableDensity = "compact" | "comfortable";

const STORAGE_KEY = "cpds-table-density";

export function useTableDensity(defaultDensity: TableDensity = "comfortable") {
  const [density, setDensityState] = useState<TableDensity>(defaultDensity);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      if (saved === "compact" || saved === "comfortable") {
        setDensityState(saved);
      }
    } catch {
      // Ignore storage access errors
    }
  }, []);

  const setDensity = useCallback((next: TableDensity) => {
    setDensityState(next);
    try {
      window.localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // Ignore storage access errors
    }
  }, []);

  const toggleDensity = useCallback(() => {
    setDensity(density === "compact" ? "comfortable" : "compact");
  }, [density, setDensity]);

  return { density, setDensity, toggleDensity };
}
