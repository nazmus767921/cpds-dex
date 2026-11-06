import { cookies } from "next/headers";
import type { Locale, I18nTranslate } from "./types";
import { bn, type Translations } from "./locales/bn";
import { en } from "./locales/en";

const dictionaries: Record<Locale, Translations> = { bn, en };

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

export async function getServerLocale(): Promise<Locale> {
  const cookieStore = await cookies();
  const lang = cookieStore.get("cpds_lang")?.value;
  return lang === "en" ? "en" : "bn";
}

export async function getServerTranslation(): Promise<{ locale: Locale; t: I18nTranslate }> {
  const locale = await getServerLocale();
  const dict = dictionaries[locale] as unknown as Record<string, unknown>;
  const bnDict = dictionaries.bn as unknown as Record<string, unknown>;

  const fn = (key: string, fallback?: string): string => {
    const val = getNestedValue(dict, key);
    if (val !== undefined) return val;
    const bnVal = getNestedValue(bnDict, key);
    if (bnVal !== undefined) return bnVal;
    return fallback ?? key;
  };

  const t = Object.assign(fn, dictionaries[locale]) as I18nTranslate;

  return { locale, t };
}
