import { describe, it, expect } from "vitest";
import { extractBadgeSuffix } from "@/domain/groups/group-badge-helpers";

describe("extractBadgeSuffix", () => {
  it("extracts suffix from Bengali slash notation", () => {
    expect(extractBadgeSuffix("১৬/১")).toBe("১");
    expect(extractBadgeSuffix("১৬/১০")).toBe("১০");
    expect(extractBadgeSuffix("১৭/২৫")).toBe("২৫");
  });

  it("extracts suffix from English/ASCII slash notation", () => {
    expect(extractBadgeSuffix("16/1")).toBe("1");
    expect(extractBadgeSuffix("16/10")).toBe("10");
  });

  it("returns whole badge when no slash is present", () => {
    expect(extractBadgeSuffix("১")).toBe("১");
    expect(extractBadgeSuffix("15")).toBe("15");
    expect(extractBadgeSuffix("GL-5")).toBe("GL-5");
  });

  it("handles whitespace correctly", () => {
    expect(extractBadgeSuffix(" ১৬/২ ")).toBe("২");
    expect(extractBadgeSuffix(" ১৬ / ৩ ")).toBe("৩");
  });

  it("returns em-dash for null, undefined, or empty strings", () => {
    expect(extractBadgeSuffix(null)).toBe("—");
    expect(extractBadgeSuffix(undefined)).toBe("—");
    expect(extractBadgeSuffix("")).toBe("—");
    expect(extractBadgeSuffix("   ")).toBe("—");
  });

  it("handles trailing slash edge cases safely", () => {
    expect(extractBadgeSuffix("১৬/")).toBe("১৬/");
  });
});
