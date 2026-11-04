import { describe, expect, it, vi } from "vitest";
import React from "react";
import { renderToString } from "react-dom/server";
import { InlineEditableCell } from "@/features/reports/components/inline-editable-cell";

vi.mock("@/features/people/actions/inline-update-action", () => ({
  updatePersonInlineFieldAction: vi.fn(),
}));

describe("InlineEditableCell with Badge Prefix", () => {
  it("renders resting value correctly with badge prefix configured", () => {
    const html = renderToString(
      <InlineEditableCell
        personId="p-1"
        field="badgeNoOriginal"
        value="১৬/২৫"
        canEdit={true}
        badgePrefix="১৬/"
      />
    );

    expect(html).toContain("১৬/২৫");
    expect(html).toContain("data-inline-editable");
  });

  it("renders placeholder when value is null", () => {
    const html = renderToString(
      <InlineEditableCell
        personId="p-1"
        field="badgeNoOriginal"
        value={null}
        canEdit={true}
        placeholder="নেই"
        badgePrefix="১৬/"
      />
    );

    expect(html).toContain("নেই");
  });

  it("renders read-only display when canEdit is false", () => {
    const html = renderToString(
      <InlineEditableCell
        personId="p-1"
        field="badgeNoOriginal"
        value="১৬/৮"
        canEdit={false}
        badgePrefix="১৬/"
      />
    );

    expect(html).toContain("১৬/৮");
    expect(html).not.toContain("data-inline-editable");
  });
});
