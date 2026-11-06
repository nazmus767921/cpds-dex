import type { Translations } from "./locales/bn";

export type Locale = "bn" | "en";

export type I18nTranslate = Translations & ((key: string, fallback?: string) => string);

export interface I18nContextType {
  locale: Locale;
  setLocale: (locale: Locale) => void;
  t: I18nTranslate;
}
