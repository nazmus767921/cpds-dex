import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import path from "node:path";
import {
  EXIT_SUBTLE,
  ICON_MORPH_VARIANTS,
  MACOS_EASE,
  SPRING_SMOOTH,
  SPRING_SNAPPY,
} from "@/lib/motion";

describe("motion tokens and reduced-motion foundation", () => {
  it("exports critically damped (zero-bounce) macOS spring presets", () => {
    expect(MACOS_EASE).toEqual([0.2, 0, 0, 1]);
    expect(SPRING_SNAPPY).toMatchObject({
      type: "spring",
      visualDuration: 0.25,
      bounce: 0,
    });
    expect(SPRING_SMOOTH).toMatchObject({
      type: "spring",
      visualDuration: 0.3,
      bounce: 0,
    });
    expect(EXIT_SUBTLE).toMatchObject({
      duration: 0.15,
      ease: [0.2, 0, 0, 1],
    });
  });

  it("pins exact contextual icon morph values", () => {
    expect(ICON_MORPH_VARIANTS.initial).toEqual({
      opacity: 0,
      scale: 0.25,
      filter: "blur(4px)",
    });
    expect(ICON_MORPH_VARIANTS.animate).toEqual({
      opacity: 1,
      scale: 1,
      filter: "blur(0px)",
    });
    expect(ICON_MORPH_VARIANTS.exit).toEqual({
      opacity: 0,
      scale: 0.25,
      filter: "blur(4px)",
    });
  });

  it("defines --ease-macos tokens and reduced-motion rule in globals.css", () => {
    const css = readFileSync(path.resolve("app/globals.css"), "utf8");
    expect(css).toContain("--ease-macos: cubic-bezier(0.2, 0, 0, 1);");
    expect(css).toContain("--ease-macos-out: cubic-bezier(0.16, 1, 0.3, 1);");
    expect(css).toContain("@media (prefers-reduced-motion: reduce)");
  });

  it("mounts MotionProvider with reducedMotion='user' in app/layout.tsx", () => {
    const providerSrc = readFileSync(
      path.resolve("components/motion-provider.tsx"),
      "utf8"
    );
    const layoutSrc = readFileSync(path.resolve("app/layout.tsx"), "utf8");
    expect(providerSrc).toContain('reducedMotion="user"');
    expect(layoutSrc).toContain("MotionProvider");
  });
});
