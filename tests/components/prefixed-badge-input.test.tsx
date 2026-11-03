import { describe, it, expect, vi } from "vitest";
import React from "react";
import { renderToString } from "react-dom/server";
import {
  PrefixedBadgeInput,
  decomposeBadge,
  composeBadge,
  normalizeBadgeInputText,
} from "@/components/shared/prefixed-badge-input";

describe("PrefixedBadgeInput Helpers", () => {
  it("decomposes standard prefixed badge into prefix and suffix", () => {
    const res = decomposeBadge("১৬/২৫", "১৬/");
    expect(res.suffix).toBe("২৫");
    expect(res.isCustom).toBe(false);
  });

  it("identifies non-prefixed or special badge as custom", () => {
    const res = decomposeBadge("SPECIAL-01", "১৬/");
    expect(res.suffix).toBe("SPECIAL-01");
    expect(res.isCustom).toBe(true);
  });

  it("composes suffix and prefix in standard mode", () => {
    expect(composeBadge("২৫", "১৬/", false)).toBe("১৬/২৫");
    expect(composeBadge("", "১৬/", false)).toBe("");
  });

  it("composes as raw string in custom mode", () => {
    expect(composeBadge("SPECIAL-01", "১৬/", true)).toBe("SPECIAL-01");
  });

  it("strips prefix on paste to prevent duplication like ১৬/১৬/২৫", () => {
    expect(normalizeBadgeInputText("১৬/২৫", "১৬/")).toBe("২৫");
    expect(normalizeBadgeInputText("16/25", "১৬/")).toBe("২৫");
    expect(normalizeBadgeInputText("১৬/১", "১৬/")).toBe("১");
  });

  it("auto-normalizes English digits to Bengali when prefix is Bengali", () => {
    expect(normalizeBadgeInputText("45", "১৬/")).toBe("৪৫");
    expect(normalizeBadgeInputText("2", "১৬/")).toBe("২");
  });

  it("preserves English digits if prefix is English", () => {
    expect(normalizeBadgeInputText("45", "16/")).toBe("45");
  });
});

describe("PrefixedBadgeInput Component SSR Rendering", () => {
  it("renders locked prefix addon and numeric suffix for standard badge", () => {
    const html = renderToString(
      <PrefixedBadgeInput
        prefix="১৬/"
        value="১৬/২৫"
        onChange={() => {}}
      />
    );
    expect(html).toContain("১৬/");
    expect(html).toContain('value="২৫"');
  });

  it("renders custom mode when value does not match prefix", () => {
    const html = renderToString(
      <PrefixedBadgeInput
        prefix="১৬/"
        value="SPECIAL-01"
        onChange={() => {}}
      />
    );
    expect(html).toContain('value="SPECIAL-01"');
  });

  it("renders custom mode toggle button", () => {
    const html = renderToString(
      <PrefixedBadgeInput
        prefix="১৬/"
        value="১৬/১"
        onChange={() => {}}
      />
    );
    expect(html).toContain("ব্যতিক্রমী");
  });
});
