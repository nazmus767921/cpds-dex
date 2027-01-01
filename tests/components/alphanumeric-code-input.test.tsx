import { describe, it, expect } from "vitest";
import React from "react";
import { renderToString } from "react-dom/server";
import { AlphanumericCodeInput } from "@/components/shared/alphanumeric-code-input";

describe("AlphanumericCodeInput", () => {
  it("renders a shadcn Input with uppercase/code attributes and value", () => {
    const html = renderToString(
      React.createElement(AlphanumericCodeInput, {
        id: "ansarId",
        "aria-label": "Ansar ID",
        value: "ARFD12345",
        onValueChange: () => {},
        placeholder: "ARFD12345",
      })
    );

    expect(html).toContain('data-slot="input"');
    expect(html).toContain('id="ansarId"');
    expect(html).toContain('aria-label="Ansar ID"');
    expect(html).toContain('value="ARFD12345"');
    expect(html).toContain('autoCapitalize="characters"');
    expect(html).toContain('spellCheck="false"');
  });
});
