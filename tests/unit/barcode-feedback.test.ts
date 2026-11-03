import { describe, it, expect } from "vitest";
import {
  normalizeScannedBarcode,
  createScanCooldownGuard,
} from "@/features/groups/lib/barcode-feedback";

describe("1D Barcode Normalization & Duplicate Cooldown Guard", () => {
  it("normalizes whitespace, unicode zero-width characters and case for 1D Ansar ID barcodes", () => {
    expect(normalizeScannedBarcode("  acfpd50352m\r\n ")).toBe("ACFPD50352M");
    expect(normalizeScannedBarcode("\u200Bacfpd50352m\u200D")).toBe("ACFPD50352M");
  });

  it("blocks duplicate scans of the same barcode within 2500ms but allows different barcodes immediately", () => {
    const guard = createScanCooldownGuard(2500);

    expect(guard.canScan("ACFPD50352M", 1000)).toBe(true);
    guard.recordScan("ACFPD50352M", 1000);

    // Same barcode 1.2s later -> blocked
    expect(guard.canScan("acfpd50352m", 2200)).toBe(false);

    // Different barcode 1.3s later -> allowed
    expect(guard.canScan("ACFPD88888M", 2300)).toBe(true);

    // Original barcode after 2.6s -> allowed again
    expect(guard.canScan("ACFPD50352M", 3600)).toBe(true);
  });

  it("resets cooldown when reset() is called", () => {
    const guard = createScanCooldownGuard(2500);
    guard.recordScan("ACFPD50352M", 1000);
    expect(guard.canScan("ACFPD50352M", 1500)).toBe(false);

    guard.reset();
    expect(guard.canScan("ACFPD50352M", 1500)).toBe(true);
  });
});
