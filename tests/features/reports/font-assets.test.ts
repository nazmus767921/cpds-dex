import { describe, it, expect } from "vitest";
import { getBornomalaFontFaces } from "@/features/reports/generators/font-assets";

describe("Bornomala Font Assets & Inliner", () => {
  it("loads and returns Base64 font data and valid @font-face CSS", () => {
    const fontFaces = getBornomalaFontFaces();

    expect(fontFaces.regularBase64).toBeDefined();
    expect(fontFaces.regularBase64.length).toBeGreaterThan(1000);

    expect(fontFaces.boldBase64).toBeDefined();
    expect(fontFaces.boldBase64.length).toBeGreaterThan(1000);

    expect(fontFaces.fontFaceCss).toContain("@font-face");
    expect(fontFaces.fontFaceCss).toContain("font-family: 'Bornomala'");
    expect(fontFaces.fontFaceCss).toContain("font-weight: 400");
    expect(fontFaces.fontFaceCss).toContain("font-weight: 700");
    expect(fontFaces.fontFaceCss).toContain("data:font/truetype;charset=utf-8;base64,");
  });
});
