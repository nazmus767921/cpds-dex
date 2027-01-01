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
    const overlayFiles = [
      "components/ui/dialog.tsx",
      "components/ui/alert-dialog.tsx",
      "components/ui/dropdown-menu.tsx",
      "components/ui/popover.tsx",
      "components/ui/tooltip.tsx",
      "components/ui/sheet.tsx",
    ];

    for (const file of overlayFiles) {
      const src = readFileSync(path.resolve(file), "utf8");
      expect(src, `${file} should not use animate-in`).not.toContain("animate-in");
      expect(src, `${file} should not use animate-out`).not.toContain("animate-out");
      expect(src, `${file} should use data-starting-style`).toContain("data-starting-style:");
      expect(src, `${file} should use data-ending-style`).toContain("data-ending-style:");
      expect(src, `${file} should use --ease-macos`).toContain("ease-(--ease-macos)");
    }
  });
});
