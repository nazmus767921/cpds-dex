import { describe, it, expect } from "vitest";
import { buildContentDisposition } from "@/lib/content-disposition";
import { NextResponse } from "next/server";

describe("buildContentDisposition", () => {
  it("formats standard ASCII filenames safely", () => {
    const header = buildContentDisposition("combined-report.xlsx");
    expect(header).toBe(
      'attachment; filename="combined-report.xlsx"; filename*=UTF-8\'\'combined-report.xlsx'
    );
  });

  it("handles Bengali Unicode filenames without ByteString errors in NextResponse", () => {
    const rawFilename = "নাজমুস_সাকিব.xlsx";
    const header = buildContentDisposition(rawFilename);

    // Verify all characters are strictly within ASCII range (code <= 127)
    for (let i = 0; i < header.length; i++) {
      expect(header.charCodeAt(i)).toBeLessThanOrEqual(127);
    }

    // Verify filename* contains percent-encoded UTF-8
    expect(header).toContain("filename*=");
    expect(header).toContain(encodeURIComponent(rawFilename));

    // Verify NextResponse does not throw ByteString TypeError
    expect(() => {
      new NextResponse("test body", {
        headers: {
          "Content-Disposition": header,
        },
      });
    }).not.toThrow();
  });

  it("handles mixed alphanumeric and Bengali filenames like 2-নাজমুস_সাকিব.pdf", () => {
    const rawFilename = "2-নাজমুস_সাকিব.pdf";
    const header = buildContentDisposition(rawFilename);

    expect(header).toContain('filename="2.pdf"');
    expect(header).toContain(`filename*=UTF-8''${encodeURIComponent(rawFilename)}`);

    expect(() => {
      new NextResponse("pdf data", {
        headers: {
          "Content-Disposition": header,
        },
      });
    }).not.toThrow();
  });

  it("supports inline disposition", () => {
    const header = buildContentDisposition("preview.pdf", "inline");
    expect(header.startsWith("inline;")).toBe(true);
  });

  it("falls back gracefully when filename is empty or only special characters", () => {
    const header = buildContentDisposition("");
    expect(header).toContain('filename="download"');
  });
});
