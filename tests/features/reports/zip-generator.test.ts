import { describe, expect, it } from "vitest";
import JSZip from "jszip";
import { createZipArchive } from "@/features/reports/generators/zip-generator";

describe("ZIP Archive Generator (Phase 7)", () => {
  it("bundles multiple files into a valid in-memory zip archive buffer", async () => {
    const files = [
      {
        filename: "2-nazmus_sakib.pdf",
        content: Buffer.from("%PDF-1.4 sample pdf content"),
      },
      {
        filename: "3-kamrul_islam.pdf",
        content: Buffer.from("%PDF-1.4 second sample pdf content"),
      },
    ];

    const zipBuffer = await createZipArchive(files);
    expect(zipBuffer).toBeInstanceOf(Buffer);
    expect(zipBuffer.length).toBeGreaterThan(0);

    // Verify it is a valid zip by unzipping with JSZip
    const loadedZip = await JSZip.loadAsync(zipBuffer);
    const filenames = Object.keys(loadedZip.files);
    expect(filenames).toContain("2-nazmus_sakib.pdf");
    expect(filenames).toContain("3-kamrul_islam.pdf");

    const content1 = await loadedZip
      .file("2-nazmus_sakib.pdf")
      ?.async("string");
    expect(content1).toBe("%PDF-1.4 sample pdf content");
  });
});
