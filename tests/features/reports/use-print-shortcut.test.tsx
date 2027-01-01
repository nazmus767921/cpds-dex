import { describe, it, expect } from "vitest";
import { isPrintShortcutEvent } from "@/features/reports/hooks/use-print-shortcut";

describe("isPrintShortcutEvent", () => {
  it("matches Ctrl+P and Cmd+P (case-insensitive)", () => {
    expect(
      isPrintShortcutEvent({
        key: "p",
        ctrlKey: true,
        metaKey: false,
        altKey: false,
        shiftKey: false,
      })
    ).toBe(true);

    expect(
      isPrintShortcutEvent({
        key: "P",
        ctrlKey: false,
        metaKey: true,
        altKey: false,
        shiftKey: false,
      })
    ).toBe(true);
  });

  it("ignores non-print keys, extra modifiers, and repeats", () => {
    expect(
      isPrintShortcutEvent({
        key: "p",
        ctrlKey: false,
        metaKey: false,
        altKey: false,
        shiftKey: false,
      })
    ).toBe(false);

    expect(
      isPrintShortcutEvent({
        key: "p",
        ctrlKey: true,
        metaKey: false,
        altKey: false,
        shiftKey: true,
      })
    ).toBe(false);

    expect(
      isPrintShortcutEvent({
        key: "p",
        ctrlKey: true,
        metaKey: false,
        altKey: true,
        shiftKey: false,
      })
    ).toBe(false);

    expect(
      isPrintShortcutEvent({
        key: "p",
        ctrlKey: true,
        metaKey: false,
        altKey: false,
        shiftKey: false,
        repeat: true,
      })
    ).toBe(false);

    expect(
      isPrintShortcutEvent({
        key: "k",
        ctrlKey: true,
        metaKey: false,
        altKey: false,
        shiftKey: false,
      })
    ).toBe(false);
  });
});
