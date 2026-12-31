"use client";

import React, {
  createContext,
  useContext,
  useEffect,
  useState,
  useCallback,
  useMemo,
  useRef,
} from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import type { Locale, I18nContextType, I18nTranslate } from "./types";
import { bn, type Translations } from "./locales/bn";
import { en } from "./locales/en";

const dictionaries: Record<Locale, Translations> = { bn, en };

export const I18nContext = createContext<I18nContextType | null>(null);

function getNestedValue(obj: Record<string, unknown>, path: string): string | undefined {
  const parts = path.split(".");
  let current: unknown = obj;
  for (const part of parts) {
    if (current && typeof current === "object" && part in (current as Record<string, unknown>)) {
      current = (current as Record<string, unknown>)[part];
    } else {
      return undefined;
    }
  }
  return typeof current === "string" ? current : undefined;
}

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const [locale, setLocaleState] = useState<Locale>("bn");
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    // Read persisted preference
    try {
      const stored = localStorage.getItem("cpds_lang") as Locale | null;
      if (stored === "en" || stored === "bn") {
        setLocaleState(stored);
        document.documentElement.lang = stored;
      } else {
        const cookieMatch = document.cookie.match(/(?:^|; )cpds_lang=([^;]*)/);
        const cookieLang = cookieMatch ? decodeURIComponent(cookieMatch[1]) : null;
        if (cookieLang === "en" || cookieLang === "bn") {
          setLocaleState(cookieLang as Locale);
          document.documentElement.lang = cookieLang;
        }
      }
    } catch {
      // fallback to bn
    }
    setMounted(true);
  }, []);

  const setLocale = useCallback((newLocale: Locale) => {
    setLocaleState(newLocale);
    try {
      localStorage.setItem("cpds_lang", newLocale);
      document.cookie = `cpds_lang=${newLocale}; path=/; max-age=31536000; SameSite=Lax`;
      document.documentElement.lang = newLocale;
    } catch {
      // ignore storage failure
    }
    router.refresh();
  }, [router]);

  const localeRef = useRef<Locale>(locale);
  useEffect(() => {
    localeRef.current = locale;
  }, [locale]);

  useEffect(() => {
    function handleLanguageShortcut(e: KeyboardEvent) {
      if (!e.altKey || !e.shiftKey || e.ctrlKey || e.metaKey || e.repeat) {
        return;
      }
      if (e.code !== "KeyL" && e.key.toLowerCase() !== "l") {
        return;
      }
      e.preventDefault();
      const nextLocale: Locale = localeRef.current === "bn" ? "en" : "bn";
      setLocale(nextLocale);
      toast.success(
        nextLocale === "en"
          ? "Language switched to English (EN)"
          : "ভাষা বাংলা (BN) এ পরিবর্তিত হয়েছে",
        { id: "language-switch", duration: 2000 }
      );
    }

    window.addEventListener("keydown", handleLanguageShortcut);
    return () => window.removeEventListener("keydown", handleLanguageShortcut);
  }, [setLocale]);

  const t = useMemo(() => {
    const fn = (key: string, fallback?: string): string => {
      const activeDict = dictionaries[locale] as unknown as Record<string, unknown>;
      const bnDict = dictionaries.bn as unknown as Record<string, unknown>;

      const val = getNestedValue(activeDict, key);
      if (val !== undefined) return val;

      const bnVal = getNestedValue(bnDict, key);
      if (bnVal !== undefined) return bnVal;

      return fallback ?? key;
    };

    return Object.assign(fn, dictionaries[locale]) as I18nTranslate;
  }, [locale]);

  const value = useMemo(
    () => ({
      locale,
      setLocale,
      t,
    }),
    [locale, setLocale, t]
  );

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n(): I18nContextType {
  const context = useContext(I18nContext);
  if (!context) {
    const fn = (key: string, fallback?: string) => fallback ?? key;
    return {
      locale: "bn",
      setLocale: () => {},
      t: Object.assign(fn, bn) as I18nTranslate,
    };
  }
  return context;
}

export const useTranslation = useI18n;
