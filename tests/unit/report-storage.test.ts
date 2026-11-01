import { describe, it, expect } from "vitest";
import {
  saveReportArtifact,
  readReportArtifact,
  deleteReportArtifact,
  getStorageRoot,
} from "@/server/storage/report-storage";

describe("report-storage", () => {
  const testRunId = "test-run-uuid-1234";

  it("saves and reads a report artifact buffer", async () => {
    const sampleBuffer = Buffer.from("PDF-MOCK-DATA");
    const storageKey = await saveReportArtifact(testRunId, "pdf", sampleBuffer);

    expect(storageKey).toContain(testRunId);
    expect(storageKey).toMatch(/\.pdf$/);

    const readBuffer = await readReportArtifact(storageKey);
    expect(readBuffer).not.toBeNull();
    expect(readBuffer?.toString()).toBe("PDF-MOCK-DATA");

    const deleted = await deleteReportArtifact(storageKey);
    expect(deleted).toBe(true);

    const afterDelete = await readReportArtifact(storageKey);
    expect(afterDelete).toBeNull();
  });

  it("rejects path traversal attacks in readReportArtifact", async () => {
    const maliciousKey = "../../../etc/passwd";
    const result = await readReportArtifact(maliciousKey);
    expect(result).toBeNull();
  });

  it("returns null for non-existent files", async () => {
    const nonExistent = "storage/reports/does-not-exist.pdf";
    const result = await readReportArtifact(nonExistent);
    expect(result).toBeNull();
  });

  it("provides resolved storage root directory", () => {
    const root = getStorageRoot();
    expect(root).toBeDefined();
    expect(typeof root).toBe("string");
  });
});
