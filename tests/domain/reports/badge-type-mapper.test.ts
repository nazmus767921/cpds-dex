import { describe, expect, it } from "vitest";
import {
  enToBnDigits,
  getBadgeTypeLabel,
} from "@/domain/reports/badge-type-mapper";

describe("Badge-Type Mapper & Bengali Numeral Formatter", () => {
  it("maps deputy head to green (সবুজ)", () => {
    expect(
      getBadgeTypeLabel({
        designationCategory: "deputy_head",
        isGroupLeader: false,
        membershipRole: null,
      })
    ).toBe("সবুজ");
  });

  it("maps assistant deputy head to amber (হলুদ)", () => {
    expect(
      getBadgeTypeLabel({
        designationCategory: "assistant_deputy_head",
        isGroupLeader: false,
        membershipRole: null,
      })
    ).toBe("হলুদ");
  });

  it("maps group leader to orange (কমলা)", () => {
    expect(
      getBadgeTypeLabel({
        designationCategory: "group_leader",
        isGroupLeader: true,
        membershipRole: null,
      })
    ).toBe("কমলা");
  });

  it("maps assistant group leader to red (লাল)", () => {
    expect(
      getBadgeTypeLabel({
        designationCategory: "assistant_group_leader",
        isGroupLeader: false,
        membershipRole: "assistant_group_leader",
      })
    ).toBe("লাল");
  });

  it("maps regular member to red (লাল)", () => {
    expect(
      getBadgeTypeLabel({
        designationCategory: null,
        isGroupLeader: false,
        membershipRole: "regular_member",
      })
    ).toBe("লাল");
  });

  it("defaults unrecognized or unspecified roles to red (লাল)", () => {
    expect(
      getBadgeTypeLabel({
        designationCategory: null,
        isGroupLeader: false,
        membershipRole: null,
      })
    ).toBe("লাল");
  });

  it("formats ASCII numbers into Bengali numerals", () => {
    expect(enToBnDigits(1)).toBe("১");
    expect(enToBnDigits(10)).toBe("১০");
    expect(enToBnDigits(25)).toBe("২৫");
    expect(enToBnDigits(100)).toBe("১০০");
    expect(enToBnDigits("16/2")).toBe("১৬/২");
    expect(enToBnDigits("0")).toBe("০");
  });
});
