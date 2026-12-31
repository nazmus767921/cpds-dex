import { describe, it, expect } from "vitest";
import React from "react";
import ReactDOMServer from "react-dom/server";
import { KeyboardShortcutsDialog } from "@/components/layout/keyboard-shortcuts-dialog";
import { I18nContext, bn, en, type I18nTranslate } from "@/lib/i18n";

function createMockI18n(locale: "bn" | "en") {
  const dict = locale === "en" ? en : bn;
  const fn = (key: string, fallback?: string) => fallback ?? key;
  const t = Object.assign(fn, dict) as unknown as I18nTranslate;
  return {
    locale,
    setLocale: () => {},
    t,
  };
}

describe("KeyboardShortcutsDialog", () => {
  it("mounts cleanly in Bengali and English contexts without throwing", () => {
    const bnHtml = ReactDOMServer.renderToString(
      <I18nContext.Provider value={createMockI18n("bn")}>
        <KeyboardShortcutsDialog open={false} onOpenChange={() => {}} />
      </I18nContext.Provider>
    );
    const enHtml = ReactDOMServer.renderToString(
      <I18nContext.Provider value={createMockI18n("en")}>
        <KeyboardShortcutsDialog open={false} onOpenChange={() => {}} />
      </I18nContext.Provider>
    );

    expect(typeof bnHtml).toBe("string");
    expect(typeof enHtml).toBe("string");
  });
});
