import { describe, expect, it } from "vitest";
import { formatBangladeshiPhone } from "@/domain/people/phone";

describe("formatBangladeshiPhone", () => {
  it("formats standard 11-digit numbers into 01XXX-XXX XXX", () => {
    expect(formatBangladeshiPhone("01794799114")).toBe("01794-799 114");
    expect(formatBangladeshiPhone("01812345678")).toBe("01812-345 678");
  });

  it("handles numbers already containing hyphens or spaces", () => {
    expect(formatBangladeshiPhone("01794-799114")).toBe("01794-799 114");
    expect(formatBangladeshiPhone("01794 799 114")).toBe("01794-799 114");
    expect(formatBangladeshiPhone("01794-799 114")).toBe("01794-799 114");
  });

  it("handles numbers with country code prefix (+880 or 880)", () => {
    expect(formatBangladeshiPhone("+8801794799114")).toBe("01794-799 114");
    expect(formatBangladeshiPhone("8801794799114")).toBe("01794-799 114");
  });

  it("converts Bengali digits into formatted ASCII number", () => {
    expect(formatBangladeshiPhone("০১৭৯৪৭৯৯১১৪")).toBe("01794-799 114");
    expect(formatBangladeshiPhone("+৮৮০১৭৯৪-৭৯৯১১৪")).toBe("01794-799 114");
  });

  it("prepends zero if the number does not start with 0 (e.g., CSV imports, Excel dropping leading zero)", () => {
    expect(formatBangladeshiPhone("1794799114")).toBe("01794-799 114");
    expect(formatBangladeshiPhone("1914890139")).toBe("01914-890 139");
    expect(formatBangladeshiPhone("1757073808")).toBe("01757-073 808");
    expect(formatBangladeshiPhone("১৭১১০১")).toBe("01711-01");
  });

  it("handles progressive real-time typing gracefully", () => {
    expect(formatBangladeshiPhone("017")).toBe("017");
    expect(formatBangladeshiPhone("01794")).toBe("01794");
    expect(formatBangladeshiPhone("017947")).toBe("01794-7");
    expect(formatBangladeshiPhone("0179479")).toBe("01794-79");
    expect(formatBangladeshiPhone("01794799")).toBe("01794-799");
    expect(formatBangladeshiPhone("017947991")).toBe("01794-799 1");
    expect(formatBangladeshiPhone("0179479911")).toBe("01794-799 11");
    expect(formatBangladeshiPhone("01794799114")).toBe("01794-799 114");
  });

  it("caps input at 11 digits", () => {
    expect(formatBangladeshiPhone("01794799114999")).toBe("01794-799 114");
  });

  it("handles empty or nullish input", () => {
    expect(formatBangladeshiPhone("")).toBe("");
    expect(formatBangladeshiPhone(null)).toBe("");
    expect(formatBangladeshiPhone(undefined)).toBe("");
  });
});
