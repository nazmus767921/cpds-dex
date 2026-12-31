import { describe, it, expect } from "vitest";
import {
  getBadgeColorClass,
  getBadgeDotColorClass,
  getDualCueBadgeLabel,
} from "@/lib/badge-colors";

describe("badge-colors dual-cue helpers", () => {
  it("returns semantic surface tokens for every badge tier", () => {
    expect(getBadgeColorClass("লাল")).toContain("--badge-member");
    expect(getBadgeColorClass("সবুজ")).toContain("--badge-deputy");
    expect(getBadgeColorClass("হলুদ")).toContain("--badge-asst-deputy");
    expect(getBadgeColorClass("কমলা")).toContain("--badge-group-leader");
    expect(getBadgeColorClass(null)).toContain("bg-muted");
  });

  it("maps every badge tier to its corresponding dot token", () => {
    expect(getBadgeDotColorClass("সবুজ")).toContain("--badge-deputy-dot");
    expect(getBadgeDotColorClass("হলুদ")).toContain("--badge-asst-deputy-dot");
    expect(getBadgeDotColorClass("কমলা")).toContain("--badge-group-leader-dot");
    expect(getBadgeDotColorClass("লাল")).toContain("--badge-member-dot");
    expect(getBadgeDotColorClass(undefined)).toContain("bg-muted-foreground");
  });

  it("formats dual-cue Bengali labels coupling role and badge color", () => {
    expect(getDualCueBadgeLabel("সবুজ")).toBe("উপ-প্রধান · সবুজ");
    expect(getDualCueBadgeLabel("হলুদ", "সহকারী উপ-প্রধান ১")).toBe(
      "সহকারী উপ-প্রধান ১ · হলুদ"
    );
    expect(getDualCueBadgeLabel("কমলা")).toBe("গ্রুপ লিডার · কমলা");
    expect(getDualCueBadgeLabel("লাল", null, true)).toBe("সহকারী লিডার · লাল");
    expect(getDualCueBadgeLabel("লাল")).toBe("আনসার · লাল");
  });
});
