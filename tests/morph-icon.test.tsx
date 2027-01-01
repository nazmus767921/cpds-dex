import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import path from "node:path";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { MorphIcon } from "@/components/ui/morph-icon";

describe("MorphIcon", () => {
  it("renders child icon cleanly on SSR without throwing", () => {
    const html = renderToStaticMarkup(
      <MorphIcon iconKey="sun">
        <svg data-testid="sun-icon" />
      </MorphIcon>
    );
    expect(html).toContain('data-testid="sun-icon"');
  });

  it("uses initial={false}, popLayout, and useReducedMotion to bypass blur/opacity under reduced motion", () => {
    const src = readFileSync(
      path.resolve("components/ui/morph-icon.tsx"),
      "utf8"
    );
    expect(src).toContain("initial={false}");
    expect(src).toContain('mode="popLayout"');
    expect(src).toContain("useReducedMotion");
    expect(src).toContain("ICON_MORPH_VARIANTS");
    expect(src).toContain("SPRING_SMOOTH");

    const bulkBarSrc = readFileSync(
      path.resolve("features/people/components/people-directory-client.tsx"),
      "utf8"
    );
    expect(bulkBarSrc).toContain("useReducedMotion");
  });
});
