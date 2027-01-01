import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import path from "node:path";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { Button } from "@/components/ui/button";

describe("UI motion primitives", () => {
  it("supports static prop on Button without leaking attribute to DOM", () => {
    const tactileHtml = renderToStaticMarkup(<Button>Save</Button>);
    const staticHtml = renderToStaticMarkup(<Button static>Save</Button>);

    expect(tactileHtml).toContain("scale-[0.96]");
    expect(staticHtml).not.toContain("scale-[0.96]");
    expect(staticHtml).not.toContain("static=");
  });

  it("uses interruptible starting-style/ending-style transitions on all overlay primitives", () => {
    const overlayExpectations: Array<{ file: string; transition: string }> = [
      { file: "components/ui/dialog.tsx", transition: "transition-[scale,opacity]" },
      { file: "components/ui/alert-dialog.tsx", transition: "transition-[scale,opacity]" },
      { file: "components/ui/dropdown-menu.tsx", transition: "transition-[scale,translate,opacity]" },
      { file: "components/ui/context-menu.tsx", transition: "transition-[scale,translate,opacity]" },
      { file: "components/ui/select.tsx", transition: "transition-[scale,translate,opacity]" },
      { file: "components/ui/popover.tsx", transition: "transition-[scale,translate,opacity]" },
      { file: "components/ui/tooltip.tsx", transition: "transition-[scale,translate,opacity]" },
      { file: "components/ui/sheet.tsx", transition: "transition-[translate,opacity]" },
    ];

    for (const { file, transition } of overlayExpectations) {
      const src = readFileSync(path.resolve(file), "utf8");
      expect(src, `${file} should not use animate-in`).not.toContain("animate-in");
      expect(src, `${file} should not use animate-out`).not.toContain("animate-out");
      expect(src, `${file} should use data-starting-style`).toContain("data-starting-style:");
      expect(src, `${file} should use data-ending-style`).toContain("data-ending-style:");
      expect(src, `${file} should use --ease-macos`).toContain("ease-(--ease-macos)");
      expect(src, `${file} should transition individual Tailwind v4 properties (${transition})`).toContain(transition);
    }

    const buttonSrc = readFileSync(path.resolve("components/ui/button.tsx"), "utf8");
    expect(buttonSrc).toContain("transition-[color,background-color,border-color,box-shadow,transform,scale]");
  });

  it("wires Ctrl+D theme toggle using resolvedTheme and documents it in shortcuts dialog", () => {
    const headerSrc = readFileSync(
      path.resolve("components/layout/app-header.tsx"),
      "utf8"
    );
    const shortcutsSrc = readFileSync(
      path.resolve("components/layout/keyboard-shortcuts-dialog.tsx"),
      "utf8"
    );
    expect(headerSrc).toContain("resolvedTheme");
    expect(headerSrc).toContain('e.key.toLowerCase() === "d"');
    expect(headerSrc).toContain("(Ctrl+D)");
    expect(shortcutsSrc).toContain('keys: ["Ctrl", "D"]');
  });
});
