import { describe, it, expect } from "vitest";
import { renderHtmlToPdf } from "@/features/reports/generators/pdf-generator";

describe("Playwright Chromium PDF Generator", () => {
  it("renders an HTML document into a valid PDF buffer", async () => {
    const sampleHtml = `
      <!DOCTYPE html>
      <html>
        <head><title>Test PDF</title></head>
        <body><h1>পরীক্ষামূলক পিডিএফ</h1><p>টেক্সট কন্টেন্ট</p></body>
      </html>
    `;

    const pdfBuffer = await renderHtmlToPdf(sampleHtml);

    expect(pdfBuffer).toBeDefined();
    expect(Buffer.isBuffer(pdfBuffer)).toBe(true);
    expect(pdfBuffer.length).toBeGreaterThan(100);

    // Standard PDF header signature check
    const header = pdfBuffer.subarray(0, 5).toString("ascii");
    expect(header).toBe("%PDF-");
  }, 40000); // 40s timeout for browser launch
});
